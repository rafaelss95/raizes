import type { Point } from '#source/client/motion/curves';
import type { Noise } from '#source/client/scenes/print-tree/print-shapes';
import type { PrintShape } from '#source/client/scenes/print-tree/print-types';
import { bezierPoints } from '#source/client/motion/curves';
import { canopyShape } from '#source/client/scenes/print-tree/canopy-branches';
import { linePath } from '#source/client/scenes/print-tree/print-shapes';

const BARK_COUNT = 70;
const ROOT_STEPS = 30;
const TRUNK_COLOR = '#5b4029';
const barkColors = ['#8a6642', '#3e2a1a', '#a17c53', '#3e2a1a'] as const;
const rootEnds = [
  { width: 12, x: 84, y: 507 },
  { width: 10, x: 118, y: 521 },
  { width: 9, x: 160, y: 530 },
  { width: 7, x: 206, y: 532 },
  { width: 9, x: 262, y: 530 },
  { width: 10, x: 304, y: 521 },
  { width: 12, x: 340, y: 506 },
] as const;

export function trunkShapes(noise: Noise): ReadonlyArray<PrintShape> {
  const { x } = canopyShape.middle;
  const roots = rootEnds.flatMap(({ width, ...end }) =>
    rootPaths({ depth: 0, end, start: { x: x + (end.x - x) * 0.03, y: 479 }, width }, noise),
  );
  return [
    { fill: TRUNK_COLOR, path: roots.join('') },
    ...barkColors.map((stroke) => ({
      opacity: 0.55,
      path: Array.from({ length: BARK_COUNT / barkColors.length }, () => barkPath(noise)).join(''),
      stroke,
      width: noise.between(0.3, 0.6),
    })),
  ];
}

function barkPath(noise: Noise): string {
  const start = { x: canopyShape.middle.x + noise.between(-10, 10), y: noise.between(438, 492) };
  const end = Math.min(start.y + noise.between(8, 26), canopyShape.root - 1);
  const lean = (start.x - canopyShape.middle.x) * (end > 478 ? 0.16 : 0.03);
  const middle = { x: start.x + noise.between(-0.7, 0.7), y: (start.y + end) / 2 };
  return linePath(bezierPoints([start, middle, middle, { x: start.x + lean, y: end }], 6));
}

function rootPaths({ depth, end, start, width }: RootShape, noise: Noise): ReadonlyArray<string> {
  const phase = noise.between(0, 6);
  const curvePoints = bezierPoints(
    [
      start,
      { x: start.x + (end.x - start.x) * 0.12, y: start.y + (end.y - start.y) * 0.75 },
      { x: (start.x + end.x) / 2, y: end.y - 3 },
      end,
    ],
    ROOT_STEPS,
  ).map(({ x, y }, index) => ({
    x,
    y: y + Math.sin(phase + index * 0.33) * 0.9 * (index / ROOT_STEPS),
  }));
  const direction = end.x > start.x ? 1 : -1;
  const forks =
    depth === 2 ? [] : Array.from({ length: 3 - depth }, () => Math.floor(noise.between(9, 26)));
  return [
    taperedPath(curvePoints, width),
    ...forks.flatMap((index) => {
      const from = curvePoints[index] ?? end;
      const forkEnd = {
        x: from.x + direction * noise.between(16, 38),
        y: from.y + noise.between(3, 11),
      };
      const forkWidth = width * (1 - index / ROOT_STEPS) ** 1.15 * 0.62 + 0.4;
      return rootPaths({ depth: depth + 1, end: forkEnd, start: from, width: forkWidth }, noise);
    }),
  ];
}

function taperedPath(points: ReadonlyArray<Point>, width: number): string {
  const edges = points.map((point, index) => {
    const before = points[index - 1] ?? point;
    const after = points[index + 1] ?? point;
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    const half = (width * (1 - index / (points.length - 1)) ** 1.15 + 0.35) / 2;
    const aside = {
      x: (-(after.y - before.y) / length) * half,
      y: ((after.x - before.x) / length) * half,
    };
    return [
      { x: point.x + aside.x, y: point.y + aside.y },
      { x: point.x - aside.x, y: point.y - aside.y },
    ] as const;
  });
  const outlinePoints = [
    edges.map(([left]) => left),
    edges.map(([, right]) => right).toReversed(),
  ].flat();
  return `${linePath(outlinePoints)}Z`;
}

type RootShape = { depth: number; end: Point; start: Point; width: number };
