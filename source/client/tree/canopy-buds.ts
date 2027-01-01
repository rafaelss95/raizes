import type { PlacedScope } from '#source/client/tree/ancestor-hosts';
import type { Bud, PlacedPerson } from '#source/client/tree/canopy-types';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { personOf } from '#source/client/family/family-store';
import {
  ancestorDepths,
  childIds,
  coupleIds,
  isFemale,
  parentIds,
} from '#source/client/family/relatives';
import { treeCopy } from '#source/client/texts/tree-texts';
import { siblingsBeside } from '#source/client/tree/ancestor-hosts';
import { isDirectRole, isRootRole } from '#source/client/tree/canopy-items';
import {
  avatarTop,
  budHeight,
  groundHeight,
  isLinesView,
  isMiniLevel,
  openGenerationCount,
} from '#source/client/tree/canopy-measures';
import { isLimbOpen, shownChildren, shownParents } from '#source/client/tree/canopy-scope';
import { budKey } from '#source/client/tree/canopy-store';
import { LimbKind, PersonRole } from '#source/client/tree/canopy-types';
import { childrenStartX, FRAME_REACH_IN_PIXELS } from '#source/client/tree/couples';

const GAP_IN_PIXELS = 7;

export function canopyBuds(
  scope: PlacedScope,
  placedPeople: ReadonlyArray<PlacedPerson>,
  placedById: ReadonlyMap<string, PlacedPerson>,
  framed: ReadonlySet<string>,
): ReadonlyArray<Bud> {
  return placedPeople.flatMap((placed) => {
    const frameReach = framed.has(placed.id) ? FRAME_REACH_IN_PIXELS : 0;
    return [
      isDirectRole(placed.role) ? budAbove(scope, placed, frameReach) : [],
      budBelow(scope, placed, placedById, frameReach),
    ].flat();
  });
}

export function isBudInBloom(
  { isOpen, key, reach }: Bud,
  positions: ReadonlyMap<string, unknown>,
): boolean {
  if (isOpen || key.startsWith(LimbKind.PARENTS)) {
    return false;
  }
  const people = [...reach].flatMap((id) => [[id], parentIds(id)].flat());
  return people.some((id) => !positions.has(id) && isBirthdayToday(id));
}

function budAbove(
  scope: PlacedScope,
  placed: PlacedPerson,
  frameReach: number,
): ReadonlyArray<Bud> {
  const { id, level, x, y } = placed;
  const edge = isLinesView() ? avatarTop(placed) : y - frameReach;
  const parents = shownParents(scope, id);
  const siblings = siblingsBeside(scope, id);
  const areParentsOpen = isLimbOpen(scope, LimbKind.PARENTS, id, level);
  const centerY = (isSmall: boolean): number => edge - GAP_IN_PIXELS - budHeight(isSmall) / 2;
  const isMini = isMiniLevel(level);
  const place = { ownerId: id, x };
  const parentsBud = {
    ...place,
    isMini,
    key: budKey(LimbKind.PARENTS, id),
    label: parentsLabel(id, parents),
    y: centerY(isMini),
  };
  if (parents.length > 0 && !areParentsOpen) {
    const ancestors = [...ancestorDepths(id).keys()].filter((ancestor) => ancestor !== id);
    return [{ ...parentsBud, isOpen: false, reach: relativesBelow(ancestors) }];
  }
  if (siblings.length > 0) {
    return [
      {
        ...place,
        isMini: false,
        isOpen: isLimbOpen(scope, LimbKind.SIBLINGS, id, level),
        key: budKey(LimbKind.SIBLINGS, id),
        label: treeCopy.siblingCount(
          siblings.length,
          siblings.every((sibling) => isFemale(sibling)),
        ),
        reach: relativesBelow(siblings),
        y: centerY(false),
      },
    ];
  }
  const canClose = parents.length > 0 && level + 1 >= openGenerationCount();
  return canClose ? [{ ...parentsBud, isOpen: true, reach: new Set() }] : [];
}

function budBelow(
  scope: PlacedScope,
  placed: PlacedPerson,
  placedById: ReadonlyMap<string, PlacedPerson>,
  frameReach: number,
): ReadonlyArray<Bud> {
  const { id, role, y } = placed;
  const children = shownChildren(scope, id);
  const [firstChild] = children;
  if (!canShowChildren(role) || firstChild == null) {
    return [];
  }
  const x = childrenStartX(placed, firstChild, placedById);
  const gap = isLinesView() ? 12 : frameReach + GAP_IN_PIXELS + budHeight(false) / 2;
  const offset = isRootRole(role) ? groundHeight() / 2 : gap;
  return [
    {
      isMini: false,
      isOpen: children.some((child) => placedById.has(child)),
      key: budKey(LimbKind.CHILDREN, id),
      label: treeCopy.childCount(
        children.length,
        children.every((child) => isFemale(child)),
      ),
      ownerId: id,
      reach: relativesBelow(children),
      x,
      y: y + placed.height + offset,
    },
  ];
}

function canShowChildren(role: PersonRole): boolean {
  const isAncestor = isDirectRole(role) && !isRootRole(role);
  return !isAncestor && role !== PersonRole.PARTNER;
}

function parentsLabel(id: string, parents: ReadonlyArray<string>): string {
  const [first] = parents;
  if (parents.length === 2) {
    return treeCopy.parents;
  }
  return first === personOf(id).father ? treeCopy.father : treeCopy.mother;
}

function relativesBelow(ids: ReadonlyArray<string>): ReadonlySet<string> {
  const reached = new Set(ids);
  for (const id of reached) {
    for (const relative of [childIds(id), coupleIds(id)].flat()) {
      reached.add(relative);
    }
  }
  return reached;
}
