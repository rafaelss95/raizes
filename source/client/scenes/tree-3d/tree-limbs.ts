import type {
  Limb,
  LeafCluster,
  TreePerson,
  TreeSide,
} from '#source/client/scenes/tree-3d/tree-types';
import type { Curve, Vector } from '#source/client/scenes/tree-3d/vectors';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { seededNoise } from '#source/client/motion/seeded-noise';
import {
  added,
  blended,
  distanceBetween,
  perpendicular,
  scaled,
  unit,
} from '#source/client/scenes/tree-3d/vectors';

export const FULL_TURN = 6.28;
export const upward: Vector = { x: 0, y: 1, z: 0 };

export function addDecoration(growth: Growth, twig: Decoration): void {
  const { count, direction, position, radius, seed, side, size, time } = twig;
  if (count === 0) {
    growth.clusters.push({ position, radius: 0.68 * size, side, time });
    return;
  }
  const childCount = count > 1 && seededNoise(seed, 1) > 0.45 ? 3 : 2;
  const spin = seededNoise(seed, 2) * FULL_TURN;
  for (let index = 0; index < childCount; index += 1) {
    const childSeed = `${seed}${index}`;
    const turn = spin + (index * FULL_TURN) / childCount + (seededNoise(childSeed, 3) - 0.5) * 0.7;
    const opening = 0.42 + seededNoise(childSeed, 4) * 0.4;
    const next = leaning(direction, { lift: 0.16, opening }, perpendicular(direction, turn));
    const length = (0.62 + seededNoise(childSeed, 5) * 0.42) * size * (0.72 + count * 0.14);
    const end = added(position, next, length);
    addLimb(growth, {
      endDirection: next,
      endRadius: radius * 0.56,
      endTime: time + 0.5,
      from: position,
      side,
      startDirection: direction,
      startRadius: radius,
      startTime: time,
      to: end,
    });
    if (count < 3) {
      const cluster = { position: blended(position, end, 0.6), radius: 0.5 * size };
      growth.clusters.push({ ...cluster, side, time: time + 0.35 });
    }
    addDecoration(growth, {
      count: count - 1,
      direction: next,
      position: end,
      radius: radius * 0.56,
      seed: childSeed,
      side,
      size: size * 0.92,
      time: time + 0.5,
    });
  }
}

export function addLimb(growth: Growth, limb: LimbEnds): Limb {
  const { endDirection, from, isTrunk = false, startDirection, to, ...rest } = limb;
  const length = distanceBetween(to, from);
  const curve: Curve = {
    end: to,
    firstControl: added(from, startDirection, length * 0.38),
    secondControl: added(to, endDirection, -length * 0.36),
    start: from,
  };
  const grown = { ...rest, curve, isTrunk };
  growth.limbs.push(grown);
  return grown;
}

export function addPerson(growth: Growth, person: TreePerson): TreePerson {
  growth.placedIds.add(person.id);
  growth.people.push(person);
  return person;
}

export function addSideLimb(growth: Growth, twig: SideTwig): void {
  const { direction, from, id, length, level, path, radius, side, startDirection, time } = twig;
  if (growth.placedIds.has(id)) {
    return;
  }
  const end = added(from, direction, length);
  const limb = addLimb(growth, {
    endDirection: direction,
    endRadius: radius * 0.55,
    endTime: time + 0.55,
    from,
    side,
    startDirection,
    startRadius: radius,
    startTime: time,
    to: end,
  });
  const person = addPerson(growth, {
    id,
    isSmaller: true,
    level,
    path: [...path, limb],
    position: end,
    side,
    time: time + 0.55,
  });
  growth.clusters.push({ position: end, radius: 0.46, side, time: time + 0.5 });
  addPartners(growth, person, twig);
  addChildren(growth, person, twig);
}

export function unplaced(growth: Growth, ids: ReadonlyArray<string>): ReadonlyArray<string> {
  return ids.filter((id) => !growth.placedIds.has(id));
}

export function leaning(direction: Vector, { lift, opening }: Lean, aside: Vector): Vector {
  const opened = added(scaled(direction, Math.cos(opening)), aside, Math.sin(opening));
  return unit(added(opened, upward, lift));
}

function addChildren(growth: Growth, parent: TreePerson, twig: SideTwig): void {
  const { direction, length, radius, side, time } = twig;
  const children = unplaced(growth, childIds(parent.id));
  const spin = seededNoise(parent.id, 1) * FULL_TURN;
  const crowding = children.length > 5 ? 1.25 : 1;
  for (const [index, child] of children.entries()) {
    const opening =
      children.length === 1 ? 0.2 : 0.42 + 0.5 * Math.sqrt(((index % 2) + 1) / 2) * crowding;
    const next = leaning(
      direction,
      { lift: 0.1, opening },
      perpendicular(direction, spin + index * 2.4),
    );
    addSideLimb(growth, {
      direction: next,
      from: parent.position,
      id: child,
      length: length * (0.72 + seededNoise(child, 2) * 0.22),
      level: parent.level - 1,
      path: parent.path,
      radius: radius * 0.6,
      side,
      startDirection: direction,
      time: time + 0.55,
    });
  }
}

function addPartners(
  growth: Growth,
  person: TreePerson,
  { direction, radius, time }: SideTwig,
): void {
  const { level, path, position, side } = person;
  for (const [index, partner] of unplaced(growth, partnerIds(person.id)).entries()) {
    const across = perpendicular(direction, 1.3 + index * 2);
    const aside = unit(added(direction, across, 1.5));
    const beside = added(position, aside, 0.46);
    const limb = addLimb(growth, {
      endDirection: aside,
      endRadius: radius * 0.3,
      endTime: time + 0.85,
      from: position,
      side,
      startDirection: direction,
      startRadius: radius * 0.5,
      startTime: time + 0.5,
      to: beside,
    });
    addPerson(growth, {
      id: partner,
      isSmaller: true,
      level,
      path: [...path, limb],
      position: beside,
      side,
      time: time + 0.85,
    });
  }
}

type Decoration = {
  count: number;
  direction: Vector;
  position: Vector;
  radius: number;
  seed: string;
  side: TreeSide;
  size: number;
  time: number;
};

export type Growth = {
  clusters: LeafCluster[];
  limbs: Limb[];
  people: TreePerson[];
  placedIds: Set<string>;
};

type Lean = { lift: number; opening: number };

type LimbEnds = {
  endDirection: Vector;
  endRadius: number;
  endTime: number;
  from: Vector;
  isTrunk?: boolean;
  side: TreeSide;
  startDirection: Vector;
  startRadius: number;
  startTime: number;
  to: Vector;
};

type SideTwig = {
  direction: Vector;
  from: Vector;
  id: string;
  length: number;
  level: number;
  path: ReadonlyArray<Limb>;
  radius: number;
  side: TreeSide;
  startDirection: Vector;
  time: number;
};
