import type { Point } from '#source/client/motion/curves';
import type { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';

const END_THICKNESS_IN_PIXELS = 2;
const ROOT_STEP = 16;

export function rootDrawing(measures: RootMeasures): RootDrawing {
  const { axis, drawnShare, facts, ground, isWide, last, middle, treeHeight } = measures;
  const points = rootPoints({ axis, ground, last, middle, start: treeHeight + 34 });
  const thickness = isWide ? 13 : 11;
  const endThickness = thickness + (END_THICKNESS_IN_PIXELS - thickness) * drawnShare;
  return {
    endingPath: `M ${(axis + sway(last)).toFixed(1)} ${last - 9} l 6 9 l -6 9 l -6 -9 Z`,
    marks: facts.map(({ kind, side, y }) => ({
      kind,
      side,
      top: y,
      x: axis + sway(y - 16),
      y: y - 18,
    })),
    rootPath: ribbonPath(points, thickness, endThickness),
    rootletPaths: facts.map((fact) => rootletPath(fact, axis)),
  };
}

function rootletPath({ width, x, y }: MeasuredFact, axis: number): string {
  const side = Math.sign(x - axis);
  const start = axis + sway(y - 16);
  const points = bezierPoints(
    [
      { x: start, y: y - 18 },
      { x: start + side * 2, y: y - 4 },
      { x: start + side * 10, y: y - 1 },
      { x: x - side * (width / 2 + 3), y },
    ],
    12,
  );
  return ribbonPath(points, 4, 1.2);
}

function rootPoints({ axis, ground, last, middle, start }: RootLine): ReadonlyArray<Point> {
  const at = (y: number): Point => ({ x: axis + sway(y), y });
  const points = [
    ...bezierPoints(
      [
        { x: middle, y: ground - 26 },
        { x: middle, y: ground + 46 },
        { x: axis + sway(start), y: ground + 18 },
        at(start),
      ],
      24,
    ),
  ];
  for (let y = start + ROOT_STEP; y < last; y += ROOT_STEP) {
    points.push(at(y));
  }
  return [...points, at(last)];
}

function sway(y: number): number {
  return Math.sin(y / 97) * 3.2 + Math.sin(y / 41 + 1.3) * 1.5;
}

type FactSigns = { kind: FactKind | null; side: string; width: number };

type MarkSigns = { kind: FactKind | null; side: string; top: number };

export type MeasuredFact = FactSigns & Point;

type RootDrawing = {
  endingPath: string;
  marks: ReadonlyArray<RootMark>;
  rootPath: string;
  rootletPaths: ReadonlyArray<string>;
};

type RootLine = { axis: number; ground: number; last: number; middle: number; start: number };

export type RootMark = MarkSigns & Point;

type RootMeasures = {
  axis: number;
  drawnShare: number;
  facts: ReadonlyArray<MeasuredFact>;
  ground: number;
  isWide: boolean;
  last: number;
  middle: number;
  treeHeight: number;
};
