import type { Point } from '#source/client/motion/curves';
import type { LeafSpray } from '#source/client/tree/leaf-spray';
import type { InkPalette } from '#source/client/tree/tree-ink';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';
import { seededRandom } from '#source/client/tree/leaf-spray';

const DRAWN_GROUND = 318;
const LAST_LEVEL = 5;
const LEAF_LEVEL = 3;
const groundRoots = [
  { depth: 22, reach: -118, thickness: 11 },
  { depth: 20, reach: 124, thickness: 11 },
  { depth: 44, reach: -84, thickness: 9 },
  { depth: 40, reach: 90, thickness: 9 },
  { depth: 60, reach: -46, thickness: 7 },
  { depth: 58, reach: 50, thickness: 7 },
];

export function timelineTree(width: number, ground: number, inks: InkPalette): TimelineTree {
  const canopy: Canopy = {
    inks,
    limbs: [],
    middle: width / 2,
    scale: ground / DRAWN_GROUND,
    sprays: [],
  };
  const { limbs, middle, scale, sprays } = canopy;
  growLimb(canopy, {
    angle: -Math.PI / 2,
    length: 44 * scale,
    level: 0,
    seed: 'tempo',
    thickness: 22 * scale,
    x: middle,
    y: ground - 34 * scale,
  });
  return {
    limbs,
    rootPaths: groundRoots.flatMap((root) => groundRootPaths(root, { ground, middle, scale })),
    sprays,
    trunkPath: trunkPath(middle, ground, scale),
  };
}

function foliageOf({ inks, middle, scale }: Canopy, limb: GrowingLimb, end: Point): Foliage {
  const { angle, level, seed } = limb;
  return {
    level,
    origin: end,
    spray: {
      angle: angle + (seededRandom(seed, 5) - 0.5) * 0.5,
      color: inks.limb,
      inks: end.x < middle ? inks.fatherLeaves : inks.motherLeaves,
      length: (level === LAST_LEVEL ? 26 : 20) * scale * (0.85 + 0.4 * seededRandom(seed, 6)),
      seed,
      ...end,
    },
  };
}

function groundRootPaths(
  { depth, reach, thickness }: (typeof groundRoots)[number],
  { ground, middle, scale }: Ground,
): ReadonlyArray<string> {
  const side = Math.sign(reach);
  const end = { x: middle + reach * scale, y: ground + depth * scale };
  const points = bezierPoints(
    [
      { x: middle + side * 5 * scale, y: ground - 30 * scale },
      { x: middle + side * 10 * scale, y: ground - 2 },
      { x: middle + reach * 0.5 * scale, y: ground + depth * 0.5 * scale },
      end,
    ],
    18,
  );
  const rootlets = [0.5, 0.74].map((progress, index) => {
    const { x, y } = points[Math.round(progress * 18)] ?? end;
    const curvePoints = bezierPoints(
      [
        { x, y },
        { x: x + side * 8 * scale, y: y + 8 * scale },
        { x: x + side * (12 - index * 4) * scale, y: y + 16 * scale },
        { x: x + side * (20 - index * 6) * scale, y: y + (24 + 6 * index) * scale },
      ],
      8,
    );
    return ribbonPath(curvePoints, 2.6 * scale, 0.6);
  });
  return [ribbonPath(points, thickness * scale, 0.8), ...rootlets];
}

function growLimb(canopy: Canopy, limb: GrowingLimb): void {
  const { angle, length, level, seed, thickness, x, y } = limb;
  const bend = (seededRandom(seed, 1) - 0.5) * 0.7;
  const along = (turn: number, reach: number): Point => ({
    x: x + Math.cos(angle + turn) * length * reach,
    y: y + Math.sin(angle + turn) * length * reach,
  });
  const end = along(0, 1);
  const points = bezierPoints([{ x, y }, along(-bend, 0.35), along(bend * 0.4, 0.7), end], 10);
  canopy.limbs.push({ level, path: ribbonPath(points, thickness, thickness * 0.66) });
  if (level >= LEAF_LEVEL) {
    canopy.sprays.push(foliageOf(canopy, limb, end));
  }
  if (level === LAST_LEVEL) {
    return;
  }
  const isTrunk = level === 0;
  for (const [index, turn] of twigTurns(level, seed).entries()) {
    const growth = 0.88 + 0.24 * seededRandom(seed, 7 + index);
    growLimb(canopy, {
      ...end,
      angle: Math.max(-Math.PI - 0.12, Math.min(0.12, angle + turn)),
      length: length * (isTrunk ? 1.05 : 0.78) * growth,
      level: level + 1,
      seed: `${seed}${index}`,
      thickness: thickness * (isTrunk ? 0.6 : 0.62),
    });
  }
}

function trunkPath(middle: number, ground: number, scale: number): string {
  const at = (x: number, y: number): string => `${middle + x * scale} ${ground - y * scale}`;
  return `M ${at(-17, 0)} C ${at(-11, 14)} ${at(-10.5, 26)} ${at(-9.5, 52)} L ${at(9.5, 52)} C ${at(10.5, 26)} ${at(11, 14)} ${at(17, 0)} Z`;
}

function twigTurns(level: number, seed: string): ReadonlyArray<number> {
  return level === 0
    ? [-0.92, -0.36, 0.3, 0.9]
    : [-0.46 - 0.2 * seededRandom(seed, 2), 0.42 + 0.22 * seededRandom(seed, 3)];
}

type Canopy = {
  inks: InkPalette;
  limbs: TreeLimb[];
  middle: number;
  scale: number;
  sprays: Foliage[];
};

export type Foliage = { level: number; origin: Point; spray: LeafSpray };

type Ground = { ground: number; middle: number; scale: number };

type GrowingLimb = {
  angle: number;
  length: number;
  level: number;
  seed: string;
  thickness: number;
  x: number;
  y: number;
};

export type TimelineTree = {
  limbs: ReadonlyArray<TreeLimb>;
  rootPaths: ReadonlyArray<string>;
  sprays: ReadonlyArray<Foliage>;
  trunkPath: string;
};

type TreeLimb = { level: number; path: string };
