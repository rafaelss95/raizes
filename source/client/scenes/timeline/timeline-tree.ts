import type { Point } from '#source/client/motion/curves';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';
import { inkPalettes, leafSprayHtml, seededRandom } from '#source/client/tree/leaf-spray';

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
const LEAF_SYMBOL =
  '<defs><g id="engraving-leaf"><path d="M0 0 C 3.500 -4.600 10 -5.200 16 0 C 10 5.200 3.500 4.600 0 0 Z"/><path d="M1 0 H 13.500" fill="none" stroke="var(--paper)" stroke-width=".7" opacity=".7"/></g></defs>';

export function currentInks(): Inks {
  const isDark = document.documentElement.dataset.theme === 'dark';
  return isDark ? inkPalettes.dark : inkPalettes.light;
}

export function timelineTreeHtml(width: number, ground: number, inks: Inks): string {
  const canopy: Canopy = {
    inks,
    leaves: [],
    limbs: [],
    middle: width / 2,
    scale: ground / DRAWN_GROUND,
  };
  const { leaves, limbs, middle, scale } = canopy;
  growLimb(canopy, {
    angle: -Math.PI / 2,
    length: 44 * scale,
    level: 0,
    seed: 'tempo',
    thickness: 22 * scale,
    x: middle,
    y: ground - 34 * scale,
  });
  const roots = groundRoots.map((root) => groundRootHtml(root, { ground, middle, scale }));
  return `${LEAF_SYMBOL}<g class="timeline-canopy"><g fill="${inks.limb}" class="wood">${trunkHtml(middle, ground, scale)}${limbs.join('')}${roots.join('')}</g>${leaves.join('')}</g>`;
}

function foliageHtml({ inks, middle, scale }: Canopy, limb: GrowingLimb, end: Point): string {
  const { angle, level, seed } = limb;
  const spray = leafSprayHtml({
    angle: angle + (seededRandom(seed, 5) - 0.5) * 0.5,
    color: inks.limb,
    inks: end.x < middle ? inks.fatherLeaves : inks.motherLeaves,
    length: (level === LAST_LEVEL ? 26 : 20) * scale * (0.85 + 0.4 * seededRandom(seed, 6)),
    seed,
    ...end,
  });
  return `<g class="foliage" data-origin="${end.x.toFixed(0)} ${end.y.toFixed(0)}" data-level="${level}">${spray}</g>`;
}

function groundRootHtml(
  { depth, reach, thickness }: (typeof groundRoots)[number],
  { ground, middle, scale }: Ground,
): string {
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
    const curve = bezierPoints(
      [
        { x, y },
        { x: x + side * 8 * scale, y: y + 8 * scale },
        { x: x + side * (12 - index * 4) * scale, y: y + 16 * scale },
        { x: x + side * (20 - index * 6) * scale, y: y + (24 + 6 * index) * scale },
      ],
      8,
    );
    return `<path d="${ribbonPath(curve, 2.6 * scale, 0.6)}"/>`;
  });
  return `<path d="${ribbonPath(points, thickness * scale, 0.8)}"/>${rootlets.join('')}`;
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
  canopy.limbs.push(
    `<path data-level="${level}" d="${ribbonPath(points, thickness, thickness * 0.66)}"/>`,
  );
  if (level >= LEAF_LEVEL) {
    canopy.leaves.push(foliageHtml(canopy, limb, end));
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

function trunkHtml(middle: number, ground: number, scale: number): string {
  const at = (x: number, y: number): string => `${middle + x * scale} ${ground - y * scale}`;
  return `<path d="M ${at(-17, 0)} C ${at(-11, 14)} ${at(-10.5, 26)} ${at(-9.5, 52)} L ${at(9.5, 52)} C ${at(10.5, 26)} ${at(11, 14)} ${at(17, 0)} Z"/>`;
}

function twigTurns(level: number, seed: string): ReadonlyArray<number> {
  return level === 0
    ? [-0.92, -0.36, 0.3, 0.9]
    : [-0.46 - 0.2 * seededRandom(seed, 2), 0.42 + 0.22 * seededRandom(seed, 3)];
}

type Canopy = { inks: Inks; leaves: string[]; limbs: string[]; middle: number; scale: number };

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

export type Inks = (typeof inkPalettes)['light'];
