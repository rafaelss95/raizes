import type { Growth } from '#source/client/scenes/tree-3d/tree-limbs';
import type { Limb, TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import type { Vector } from '#source/client/scenes/tree-3d/vectors';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import {
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { seededNoise } from '#source/client/motion/seeded-noise';
import {
  FULL_TURN,
  UPWARD,
  addDecoration,
  addLimb,
  addPerson,
  addSideLimb,
  leaning,
  unplaced,
} from '#source/client/scenes/tree-3d/tree-limbs';
import { TreeSide } from '#source/client/scenes/tree-3d/tree-types';
import { added, curvePoint, perpendicular, unit } from '#source/client/scenes/tree-3d/vectors';

const PARTNER_LIMIT = 2;
const limbLengths = [1.85, 1.5, 1.3, 1.12, 1, 0.9];
const sideSigns = {
  [TreeSide.FATHER]: -1,
  [TreeSide.MOTHER]: 1,
  [TreeSide.ROOT]: -1,
} satisfies Record<TreeSide, number>;
const limbOpenings = [0.6, 0.6, 0.56, 0.52, 0.5, 0.48];

export function growAncestors(growth: Growth, joint: Joint): void {
  const { id } = joint.person;
  const siblings = unplaced(growth, siblingIds(id));
  addPartners(growth, joint);
  addSiblings(growth, joint, siblings);
  if (joint.person.level === 0) {
    addRootChildren(growth, joint);
  }
  const { father, mother } = personOf(id);
  addParent(growth, joint, { id: father, seed: `${id}pai`, side: TreeSide.FATHER });
  addParent(growth, joint, { id: mother, seed: `${id}mae`, side: TreeSide.MOTHER });
}

function addKnownParent(growth: Growth, joint: Joint, id: string, beginning: ParentLimb): void {
  const { person, radius } = joint;
  const { from, length, seed, ...limb } = beginning;
  const { endDirection, side } = limb;
  const { level, path, time } = person;
  const end = added(from, endDirection, length);
  const endRadius = radius * 0.7;
  const ownLimb = addLimb(growth, {
    ...limb,
    endRadius,
    endTime: time + 0.82,
    from,
    startRadius: radius * 0.82,
    to: end,
  });
  const ancestor = addPerson(growth, {
    id,
    isSmaller: false,
    level: level + 1,
    path: [...path, ownLimb],
    position: end,
    side,
    time: time + 0.82,
  });
  const aside = perpendicular(endDirection, seededNoise(seed, 6) * FULL_TURN);
  addDecoration(growth, {
    count: 2,
    direction: unit(added(aside, endDirection, 0.7)),
    position: curvePoint(ownLimb.curve, 0.62),
    radius: endRadius * 0.5,
    seed: `${seed}x`,
    side,
    size: 0.82,
    time: time + 0.6,
  });
  growAncestors(growth, {
    direction: endDirection,
    limb: ownLimb,
    person: ancestor,
    radius: endRadius,
  });
}

function addParent(growth: Growth, joint: Joint, { id, seed, side }: ParentSlot): void {
  const { direction, person } = joint;
  const { level, position, time } = person;
  const beginning = {
    endDirection: parentDirection(joint, side),
    from: position,
    length: valueAt(limbLengths, level) * (0.94 + seededNoise(seed, 1) * 0.14),
    seed,
    side: level === 0 ? side : person.side,
    startDirection: direction,
    startTime: time,
  };
  if (isKnownPerson(id) && !growth.placedIds.has(id)) {
    addKnownParent(growth, joint, id, beginning);
  } else {
    addUnknownParent(growth, joint, beginning);
  }
}

function addPartners(growth: Growth, { direction, person, radius }: Joint): void {
  const { id, level, path, position, side, time } = person;
  const spin = seededNoise(id, 4) * FULL_TURN;
  const partners = unplaced(growth, partnerIds(id))
    .filter((partner) => !childIds(partner).some((child) => growth.placedIds.has(child)))
    .slice(0, PARTNER_LIMIT);
  for (const [index, partner] of partners.entries()) {
    const across = perpendicular(direction, spin + 1.2 + index * 2.6);
    const aside = unit(added(across, direction, 0.35));
    const end = added(position, aside, 0.62);
    const limb = addLimb(growth, {
      endDirection: aside,
      endRadius: radius * 0.16,
      endTime: time + 0.5,
      from: position,
      side,
      startDirection: direction,
      startRadius: radius * 0.3,
      startTime: time + 0.1,
      to: end,
    });
    addPerson(growth, {
      id: partner,
      isSmaller: true,
      level,
      path: [...path, limb],
      position: end,
      side,
      time: time + 0.5,
    });
  }
}

function addRootChildren(growth: Growth, { direction, limb, person }: Joint): void {
  const children = unplaced(growth, childIds(person.id));
  for (const [index, child] of children.entries()) {
    const angle = (index * FULL_TURN) / children.length + 0.6;
    addSideLimb(growth, {
      direction: unit({ x: Math.cos(angle), y: 0.42, z: Math.sin(angle) }),
      from: curvePoint(limb.curve, 0.42),
      id: child,
      length: 1.5,
      level: -1,
      path: [],
      radius: 0.08,
      side: TreeSide.ROOT,
      startDirection: direction,
      time: person.time,
    });
  }
}

function addSiblings(growth: Growth, joint: Joint, siblings: ReadonlyArray<string>): void {
  const { direction, limb, person, radius } = joint;
  const { id, level, path, side, time } = person;
  const isRoot = level === 0;
  const spin = seededNoise(id, 4) * FULL_TURN;
  const from = curvePoint(limb.curve, isRoot ? 0.6 : 0.74);
  for (const [index, sibling] of siblings.entries()) {
    const across = perpendicular(direction, spin + (index * FULL_TURN) / siblings.length);
    const aside = added(across, direction, 0.42);
    addSideLimb(growth, {
      direction: unit(added(aside, UPWARD, isRoot ? 0.3 : 0.12)),
      from,
      id: sibling,
      length: (isRoot ? 1.3 : 0.95) + seededNoise(sibling, 3) * 0.35,
      level,
      path,
      radius: Math.max(0.035, radius * 0.34),
      side,
      startDirection: direction,
      time: time - 0.1,
    });
  }
}

function addUnknownParent(growth: Growth, joint: Joint, beginning: ParentLimb): void {
  const { person, radius } = joint;
  const { from, length, seed, ...limb } = beginning;
  const { endDirection, side } = limb;
  const endTime = person.time + 0.6;
  const end = added(from, endDirection, length * 0.6);
  addLimb(growth, {
    ...limb,
    endRadius: radius * 0.4,
    endTime,
    from,
    startRadius: radius * 0.62,
    to: end,
  });
  addDecoration(growth, {
    count: Math.max(2, 3 - Math.floor(person.level / 3)),
    direction: endDirection,
    position: end,
    radius: radius * 0.4,
    seed,
    side,
    size: 1,
    time: endTime,
  });
}

function parentDirection({ direction, person }: Joint, side: TreeSide): Vector {
  const { id, level } = person;
  const sign = sideSigns[side];
  const opening = valueAt(limbOpenings, level);
  const aside: Vector =
    level === 0
      ? { x: 1, y: 0, z: 0.22 * sign }
      : perpendicular(direction, seededNoise(id, 5) * 1.1 + level * 1.15);
  return leaning(direction, { lift: level > 1 ? 0.12 : 0.26, opening: opening * sign }, aside);
}

function siblingIds(id: string): ReadonlyArray<string> {
  const siblings = [
    parentIds(id).flatMap((parent) => childIds(parent)),
    siblingsWithoutParents(id),
  ].flat();
  return [...new Set(siblings)].filter((sibling) => sibling !== id);
}

function valueAt(values: ReadonlyArray<number>, level: number): number {
  return values[level] ?? values.at(-1) ?? 0;
}

type Joint = { direction: Vector; limb: Limb; person: TreePerson; radius: number };

type ParentLimb = {
  endDirection: Vector;
  from: Vector;
  length: number;
  seed: string;
  side: TreeSide;
  startDirection: Vector;
  startTime: number;
};

type ParentSlot = { id: string | undefined; seed: string; side: TreeSide };
