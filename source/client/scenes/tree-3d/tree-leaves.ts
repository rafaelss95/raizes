import type { Leaf, LeafCluster, TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import type { Vector } from '#source/client/scenes/tree-3d/vectors';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { FULL_TURN } from '#source/client/scenes/tree-3d/tree-limbs';
import { TreeSide } from '#source/client/scenes/tree-3d/tree-types';
import { distanceBetween } from '#source/client/scenes/tree-3d/vectors';

const CLUSTER_LEAVES = 46;
const LEAF_LIMIT = 10_500;
const bark: LeafColor = { blue: 0.12, green: 0.19, red: 0.27 };
const leafColors = {
  [TreeSide.FATHER]: [
    { blue: 0.4, green: 0.6, red: 0.36 },
    { blue: 0.48, green: 0.7, red: 0.48 },
    { blue: 0.35, green: 0.49, red: 0.27 },
  ],
  [TreeSide.MOTHER]: [
    { blue: 0.32, green: 0.62, red: 0.8 },
    { blue: 0.42, green: 0.72, red: 0.88 },
    { blue: 0.26, green: 0.5, red: 0.66 },
  ],
  [TreeSide.ROOT]: [
    { blue: 0.38, green: 0.66, red: 0.56 },
    { blue: 0.46, green: 0.74, red: 0.7 },
    { blue: 0.36, green: 0.58, red: 0.44 },
  ],
} satisfies Record<TreeSide, ReadonlyArray<LeafColor>>;

export function flexibilityAt({ x, y, z }: Vector): number {
  return Math.min(1.3, Math.max(0, (y - 1.6) * 0.12 + Math.hypot(x, z) * 0.12));
}

export function leavesAround(
  clusters: ReadonlyArray<LeafCluster>,
  canopy: Canopy,
): ReadonlyArray<Leaf> {
  const leafShare = Math.min(CLUSTER_LEAVES, Math.floor(LEAF_LIMIT / clusters.length));
  return clusters.flatMap((cluster, clusterIndex) => {
    const share = Math.min(1.25, cluster.radius / 0.5);
    const leafCount = Math.max(6, Math.round(leafShare * share));
    return Array.from({ length: leafCount }, (_empty, index) =>
      leafOf(cluster, canopy, { index, name: `f${clusterIndex}` }),
    );
  });
}

export function lightAt({ x, y, z }: Vector, people: ReadonlyArray<TreePerson>): number {
  let sum = 0;
  for (const { isSmaller, position } of people) {
    const distance = (x - position.x) ** 2 + (y - position.y) ** 2 + (z - position.z) ** 2;
    sum += (isSmaller ? 0.45 : 1) / (1 + distance * 9);
  }
  return sum / (1 + sum * 0.55);
}

function leafColor(side: TreeSide, choice: number, brightness: number): Leaf['color'] {
  const { blue, green, red } = leafColors[side][Math.floor(choice * 2.99)] ?? bark;
  return [red * brightness, green * brightness, blue * brightness];
}

function leafOf(cluster: LeafCluster, canopy: Canopy, seed: LeafSeed): Leaf {
  const { middle, people, radius } = canopy;
  const noise = (index: number): number => seededNoise(seed.name, index);
  const first = seed.index * 5;
  const angle = noise(first) * FULL_TURN;
  const rise = noise(first + 1) * 2 - 1;
  const reach = Math.cbrt(noise(first + 2)) * cluster.radius;
  const width = Math.sqrt(1 - rise * rise);
  const position = {
    x: cluster.position.x + Math.cos(angle) * width * reach,
    y: cluster.position.y + rise * reach * 0.8,
    z: cluster.position.z + Math.sin(angle) * width * reach,
  };
  const outside = distanceBetween(position, middle) / radius;
  return {
    color: leafColor(cluster.side, noise(first + 3), 0.86 + noise(first + 4) * 0.28),
    flexibility: flexibilityAt(position),
    light: lightAt(position, people),
    occlusion: Math.min(1, 0.42 + outside * 0.62 + Math.max(0, position.y - middle.y) * 0.05),
    phase: angle,
    position,
    size: 0.17 + noise(seed.index * 11) * 0.13,
    spin: { x: angle, y: rise * 1.5, z: noise(seed.index * 7) * FULL_TURN },
    time: cluster.time + 0.1 + noise(seed.index * 3) * 0.7,
  };
}

type Canopy = { middle: Vector; people: ReadonlyArray<TreePerson>; radius: number };

type LeafColor = { blue: number; green: number; red: number };

type LeafSeed = { index: number; name: string };
