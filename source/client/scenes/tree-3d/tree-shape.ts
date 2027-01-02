import type { Growth } from '#source/client/scenes/tree-3d/tree-limbs';
import type { Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import type { Curve, Vector } from '#source/client/scenes/tree-3d/vectors';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { growAncestors } from '#source/client/scenes/tree-3d/tree-ancestors';
import { leavesAround } from '#source/client/scenes/tree-3d/tree-leaves';
import { addLimb, addPerson, upward } from '#source/client/scenes/tree-3d/tree-limbs';
import { TreeSide } from '#source/client/scenes/tree-3d/tree-types';
import { added, distanceBetween, rotated, scaled } from '#source/client/scenes/tree-3d/vectors';
import { greatest } from '#source/domain/extremes';

const CANOPY_CLOSING = 0.8;
const GROUND_ROOT_COUNT = 9;
const downward: Vector = { x: 0, y: -1, z: 0 };
const trunkTop: Vector = { x: 0.06, y: 2.7, z: 0 };

export function buildTree3D(rootId: string): Tree3D {
  const growth = grownFrom(rootId);
  closeCanopy(growth);
  const { limbs, people, clusters } = growth;
  const topEdge = greatest(clusters.map(({ position }) => position.y));
  const middle = { x: 0, y: trunkTop.y + (topEdge - trunkTop.y) * 0.45, z: 0 };
  const radius = greatest(clusters.map(({ position }) => distanceBetween(position, middle)));
  return {
    canopyRadius: radius,
    canopyWidth: greatest(clusters.map(({ position }) => Math.hypot(position.x, position.z))),
    growthEnd: greatest(clusters.map(({ time }) => time)) + 1.5,
    leaves: leavesAround(clusters, { middle, people, radius }),
    limbs,
    people,
    topEdge,
  };
}

export function peopleInTree3D(rootId: string): ReadonlySet<string> {
  return grownFrom(rootId).placedIds;
}

function addGroundRoot(growth: Growth, index: number): void {
  const seed = `ground-root${index}`;
  const angle = index * 0.698 + seededNoise(seed, 1) * 0.4;
  const outward = { x: Math.cos(angle), y: 0, z: Math.sin(angle) };
  const length = 1.5 + seededNoise(seed, 2) * 1.5;
  const end = scaled(outward, length);
  const bent = rotated(outward, upward, (seededNoise(seed, 3) - 0.5) * 1.1);
  const root = { isTrunk: true, side: TreeSide.ROOT };
  growth.limbs.push({
    ...root,
    curve: {
      end: added(end, downward, 0.05),
      firstControl: { ...scaled(outward, 0.5), y: 0.12 },
      secondControl: { ...added(end, bent, -length * 0.4), y: 0.05 },
      start: { ...scaled(outward, 0.12), y: 0.34 },
    },
    endRadius: 0.01,
    endTime: 0.9,
    startRadius: 0.15,
    startTime: 0.05,
  });
  const middle = { x: outward.x * length * 0.55, y: 0.03, z: outward.z * length * 0.55 };
  const aside = rotated(outward, upward, seededNoise(seed, 4) > 0.5 ? 0.8 : -0.8);
  const rootletEnd = added(middle, aside, length * 0.45);
  growth.limbs.push({
    ...root,
    curve: {
      end: added(rootletEnd, downward, 0.06),
      firstControl: added(middle, outward, 0.25),
      secondControl: added(rootletEnd, aside, -0.2),
      start: middle,
    },
    endRadius: 0.008,
    endTime: 1.1,
    startRadius: 0.075,
    startTime: 0.5,
  });
}

function closeCanopy({ limbs, people, clusters }: Growth): void {
  for (const limb of limbs) {
    if (limb.isTrunk) {
      continue;
    }
    limb.curve = closedCurve(limb.curve);
  }
  for (const placed of [people, clusters].flat()) {
    placed.position = closedPoint(placed.position);
  }
}

function closedCurve({ end, firstControl, secondControl, start }: Curve): Curve {
  return {
    end: closedPoint(end),
    firstControl: closedPoint(firstControl),
    secondControl: closedPoint(secondControl),
    start: closedPoint(start),
  };
}

function closedPoint({ x, y, z }: Vector): Vector {
  return { x: x * CANOPY_CLOSING, y, z: z * CANOPY_CLOSING };
}

function grownFrom(rootId: string): Growth {
  const growth: Growth = { clusters: [], limbs: [], people: [], placedIds: new Set([rootId]) };
  const trunk = addLimb(growth, {
    endDirection: { x: -0.04, y: 1, z: 0 },
    endRadius: 0.25,
    endTime: 1.6,
    from: { x: 0, y: -0.12, z: 0 },
    isTrunk: true,
    side: TreeSide.ROOT,
    startDirection: { x: 0.05, y: 1, z: 0 },
    startRadius: 0.4,
    startTime: 0.5,
    to: trunkTop,
  });
  const root = addPerson(growth, {
    id: rootId,
    isSmaller: false,
    level: 0,
    path: [],
    position: trunkTop,
    side: TreeSide.ROOT,
    time: 1.6,
  });
  growAncestors(growth, { direction: upward, limb: trunk, person: root, radius: 0.25 });
  for (let index = 0; index < GROUND_ROOT_COUNT; index += 1) {
    addGroundRoot(growth, index);
  }
  return growth;
}
