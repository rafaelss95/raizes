import type { Point } from '#source/client/motion/curves';
import type { PlacedScope } from '#source/client/tree/ancestor-hosts';
import type { Limb, PersonCluster, PlacedPerson } from '#source/client/tree/canopy-types';
import type { LayoutEdge } from '#source/client/tree/layout-types';
import { groupedBy } from '#source/client/family/grouped';
import { parentIds, siblingsWithoutParents } from '#source/client/family/relatives';
import { bezierPoints } from '#source/client/motion/curves';
import { siblingsBeside } from '#source/client/tree/ancestor-hosts';
import { isDirectRole } from '#source/client/tree/canopy-items';
import { cardSize, groundHeight } from '#source/client/tree/canopy-measures';
import { isLimbOpen, shownChildren } from '#source/client/tree/canopy-scope';
import { LimbKind, PersonRole } from '#source/client/tree/canopy-types';
import { childrenStartX } from '#source/client/tree/couples';
import { twinPoints } from '#source/client/tree/twin-limbs';

const CURVE_STEPS = 22;
const LOOSE_LIMB_WIDTH_IN_PIXELS = 5;

export function canopyEdges(
  placedPeople: ReadonlyArray<PlacedPerson>,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlyArray<LayoutEdge> {
  const toParents = placedPeople.flatMap(({ id, role }) =>
    placedParents(id, placedById).map((parent) => ({
      child: id,
      isCollateral: !isDirectRole(role),
      parent: parent.id,
    })),
  );
  const toSiblings = placedPeople.flatMap((placed) =>
    isDirectRole(placed.role)
      ? looseSiblings(placed, placedPeople).map((sibling) => ({
          child: sibling.id,
          isCollateral: true,
          parent: placed.id,
        }))
      : [],
  );
  return [toParents, toSiblings].flat();
}

export function canopyLimbs(scope: PlacedScope, items: CanopyItems): ReadonlyArray<Limb> {
  const above = items.placedPeople.flatMap((placed) =>
    isDirectRole(placed.role)
      ? [looseSiblingLimbs(placed, items), parentLimbs(scope, placed, items)].flat()
      : [],
  );
  const below = items.placedPeople.flatMap((placed) => childLimbs(scope, placed, items));
  return [above, below].flat();
}

function childLimbs(
  scope: PlacedScope,
  placed: PlacedPerson,
  items: CanopyItems,
): ReadonlyArray<Limb> {
  const { boxes, placedById } = items;
  const { id, role, y } = placed;
  const isRoot = role === PersonRole.ROOT;
  if (role === PersonRole.PARTNER || (isDirectRole(role) && !isRoot)) {
    return [];
  }
  const top = (isRoot ? cardSize.height + groundHeight() : y + placed.height) - 4;
  const startOf = (childId: string): Point => ({
    x: childrenStartX(placed, childId, placedById),
    y: top,
  });
  const base: LimbBase = {
    isFork: false,
    isUnderground: isRoot || role === PersonRole.DESCENDANT,
    parentId: id,
  };
  const box = boxes.find((cluster) => cluster.ownerId === id && cluster.y > y + 20);
  if (box != null) {
    const [childId = id] = box.ids;
    const start = startOf(childId);
    const middle = { x: (start.x + box.x) / 2, y: (start.y + box.y) / 2 };
    const points = [start, middle, { x: box.x, y: box.y + 6 }];
    const width = isRoot ? 16 : 6;
    return [{ ...base, childId, endWidth: 4, points, startWidth: width }];
  }
  const children = childrenFromAfar(scope, placed, placedById);
  const starts = groupedBy(children, (child) => startOf(child.id).x);
  return [...starts].flatMap(([x, ofStart]) =>
    limbsToChildren({ base, children: ofStart, isRoot, start: { x, y: top } }, items),
  );
}

function childrenFromAfar(
  scope: PlacedScope,
  { id, x }: PlacedPerson,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlyArray<PlacedPerson> {
  return shownChildren(scope, id)
    .flatMap((child) => {
      const placed = placedById.get(child);
      const isLoose = placed == null || placed.isLeaf || !isBelow(placed.role);
      return isLoose ? [] : [placed];
    })
    .toSorted((one, other) => Math.abs(other.x - x) - Math.abs(one.x - x));
}

function forkLimbs(
  { id, x, y }: PlacedPerson,
  parents: ReadonlyArray<PlacedPerson>,
  thickness: number,
): ReadonlyArray<Limb> {
  const base = y - 28;
  const middle = base - 22;
  const fork = { childId: id, isFork: true, isUnderground: false };
  return [
    {
      ...fork,
      endWidth: thickness * 0.92,
      parentId: id,
      points: [
        { x, y: y + 8 },
        { x, y: y - 12 },
        { x, y: base - 2 },
      ],
      startWidth: thickness,
    },
    ...parents.map((parent) => ({
      ...fork,
      endWidth: Math.max(3, thickness * 0.6),
      parentId: parent.id,
      points: bezierPoints(
        [
          { x, y: base + 2 },
          { x, y: middle },
          { x: parent.x, y: middle },
          { x: parent.x, y: parent.y + parent.height - 4 },
        ],
        CURVE_STEPS,
      ),
      startWidth: thickness * 0.9,
    })),
  ];
}

function isBelow(role: PersonRole): boolean {
  return role === PersonRole.DESCENDANT || role === PersonRole.GRANDCHILD;
}

function limbsToChildren(
  { base, children, isRoot, start }: ChildrenPlace,
  items: CanopyItems,
): ReadonlyArray<Limb> {
  const { x } = start;
  const [onlyChild] = children;
  if (onlyChild != null && children.length === 1 && Math.abs(onlyChild.x - x) < 2) {
    const middle = { x, y: (start.y + onlyChild.y) / 2 };
    const points = [start, middle, { x: onlyChild.x, y: onlyChild.y + 6 }];
    const width = isRoot ? 16 : 6;
    return [{ ...base, childId: onlyChild.id, endWidth: 4, points, startWidth: width }];
  }
  return children.flatMap((child) => {
    const link = { ...base, childId: child.id };
    const fork = { x, y: child.y - 22 };
    const points = [start, { x, y: (start.y + fork.y) / 2 }, fork];
    return [
      { ...link, endWidth: 5, points, startWidth: isRoot ? 14 : 6 },
      siblingLimb({ link, sibling: child, start: fork, thickness: isRoot ? 10 : 5 }, items),
    ];
  });
}

function looseSiblingLimbs(
  placed: PlacedPerson,
  { placedPeople }: CanopyItems,
): ReadonlyArray<Limb> {
  const siblings = looseSiblings(placed, placedPeople);
  if (siblings.length === 0) {
    return [];
  }
  const { id, x, y } = placed;
  const start = { x, y: y - 20 };
  const base = { isFork: false, isUnderground: false, parentId: id };
  const points = [{ x, y: y + 8 }, { x, y: y - 8 }, start];
  return [
    {
      ...base,
      childId: id,
      endWidth: LOOSE_LIMB_WIDTH_IN_PIXELS,
      points,
      startWidth: LOOSE_LIMB_WIDTH_IN_PIXELS,
    },
    ...siblings.map((sibling) =>
      sideLimb(start, sibling, { ...base, childId: sibling.id }, LOOSE_LIMB_WIDTH_IN_PIXELS),
    ),
  ];
}

function looseSiblings(
  { id, level }: PlacedPerson,
  placedPeople: ReadonlyArray<PlacedPerson>,
): ReadonlyArray<PlacedPerson> {
  const siblings = siblingsWithoutParents(id);
  return placedPeople.filter(
    (other) =>
      other.role === PersonRole.COLLATERAL && other.level === level && siblings.includes(other.id),
  );
}

function parentLimbs(
  scope: PlacedScope,
  placed: PlacedPerson,
  items: CanopyItems,
): ReadonlyArray<Limb> {
  const { boxes, placedById } = items;
  const { id, level, x, y } = placed;
  const parents = placedParents(id, placedById);
  const [parent] = parents;
  if (parent == null || !isLimbOpen(scope, LimbKind.PARENTS, id, level)) {
    return [];
  }
  const start = { x, y: y - 20 };
  const thickness = Math.max(4, 22 * 0.66 ** level);
  const sideWidth = Math.max(4, thickness * 0.42);
  const base = { isFork: false, isUnderground: false, parentId: parent.id };
  const toSiblings = siblingsFromAfar(scope, placed, parents, items).flatMap((sibling) => {
    const ofSibling = placedParents(sibling.id, placedById);
    return ofSibling.some((other) => !parents.includes(other))
      ? forkLimbs(sibling, ofSibling, Math.max(5, thickness * 0.4))
      : [
          siblingLimb(
            { link: { ...base, childId: sibling.id }, sibling, start, thickness: sideWidth },
            items,
          ),
        ];
  });
  const toBoxes = boxes.flatMap((box) => {
    const isOfSiblings = box.ids.some((one) => placedById.get(one)?.role === PersonRole.COLLATERAL);
    return box.ownerId === id && isOfSiblings
      ? [sideLimb(start, box, { ...base, childId: id }, sideWidth)]
      : [];
  });
  return [toSiblings, toBoxes, forkLimbs(placed, parents, thickness)].flat();
}

function placedParents(
  id: string,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlyArray<PlacedPerson> {
  return parentIds(id).flatMap((parent) => placedById.get(parent) ?? []);
}

function siblingLimb({ link, sibling, start, thickness }: SiblingPlace, items: CanopyItems): Limb {
  const points = twinPoints(start, sibling, items);
  return points == null
    ? sideLimb(start, sibling, link, thickness)
    : { ...link, endWidth: Math.max(2.4, thickness * 0.55), points, startWidth: thickness };
}

function siblingsFromAfar(
  scope: PlacedScope,
  { id, level, x }: PlacedPerson,
  parents: ReadonlyArray<PlacedPerson>,
  { placedPeople }: CanopyItems,
): ReadonlyArray<PlacedPerson> {
  const beside = siblingsBeside(scope, id);
  const isSibling = (other: PlacedPerson): boolean =>
    beside.includes(other.id) &&
    parentIds(other.id).some((one) => parents.some((parent) => parent.id === one));
  return placedPeople
    .filter(
      (other) =>
        other.role === PersonRole.COLLATERAL &&
        !other.isLeaf &&
        other.level === level &&
        isSibling(other),
    )
    .toSorted((one, other) => Math.abs(other.x - x) - Math.abs(one.x - x));
}

function sideLimb(start: Point, target: Point, link: LimbLink, thickness: number): Limb {
  const direction = target.x < start.x ? -1 : 1;
  const radius = Math.min(18, Math.abs(target.x - start.x));
  const end = { x: target.x, y: target.y + 6 };
  const turn = { x: target.x - direction * radius, y: start.y };
  const curve = bezierPoints(
    [turn, { x: target.x - direction * 4, y: start.y }, { x: target.x, y: start.y + 3 }, end],
    CURVE_STEPS,
  );
  return {
    ...link,
    endWidth: Math.max(2.4, thickness * 0.55),
    points: radius < 2 ? [start, end] : [start, turn, ...curve.slice(1)],
    startWidth: thickness,
  };
}

export type CanopyItems = {
  boxes: ReadonlyArray<PersonCluster>;
  placedById: ReadonlyMap<string, PlacedPerson>;
  placedPeople: ReadonlyArray<PlacedPerson>;
};

type ChildrenPlace = {
  base: LimbBase;
  children: ReadonlyArray<PlacedPerson>;
  isRoot: boolean;
  start: Point;
};

type LimbBase = { isFork: boolean; isUnderground: boolean; parentId: string };

type LimbLink = { childId: string; isFork: boolean; isUnderground: boolean; parentId: string };

type SiblingPlace = { link: LimbLink; sibling: PlacedPerson; start: Point; thickness: number };
