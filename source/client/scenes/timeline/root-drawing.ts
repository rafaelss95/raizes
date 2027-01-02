import type { Point } from '#source/client/motion/curves';
import type { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';

const END_THICKNESS_IN_PIXELS = 2;
const OVERLAP_STEPS = 2;
const ROOT_STEP = 16;
export const YEARS_IN_STRETCH = 10;
const thicknesses = { narrow: 11, wide: 13 };
export const ungrownRoot: GrownRoot = { bottom: 0, stretches: [], thickness: null, yearTops: [] };

export function grownRoot(known: GrownRoot, page: RootPage): GrownRoot {
  const { bottom, years } = page;
  const line = rootLine(known, page);
  const firstTop = known.yearTops.length === 0 ? 0 : known.bottom;
  const stretches: DrawnStretch[] = [];
  for (let first = 0; first < years.length; first += YEARS_IN_STRETCH) {
    const next = years[first + YEARS_IN_STRETCH];
    const part = {
      bottom: next == null ? bottom : Math.round(next.top),
      top: stretches.at(-1)?.bottom ?? firstTop,
      years: years.slice(first, first + YEARS_IN_STRETCH),
    };
    stretches.push(drawnStretch(part, line, page));
  }
  return {
    bottom,
    stretches: [known.stretches, stretches].flat(),
    thickness: line.thicknessAt(indexFrom(line.points, bottom)),
    yearTops: [known.yearTops, years.map(({ top }) => top)].flat(),
  };
}

function drawnStretch(part: StretchPart, line: RootLine, { axis }: RootPage): DrawnStretch {
  const { bottom, top, years } = part;
  const { ending, points, thicknessAt } = line;
  const facts = years.flatMap((year) => year.facts);
  const first = Math.max(0, indexFrom(points, top) - OVERLAP_STEPS);
  const last = Math.min(points.length - 1, indexFrom(points, bottom) + OVERLAP_STEPS);
  const root = ribbonPath(
    raised(points.slice(first, last + 1), top),
    thicknessAt(first),
    thicknessAt(last),
  );
  const rootlets = facts.map((fact) => ribbonPath(raised(rootletPoints(fact, axis), top), 4, 1.2));
  const endings = ending == null || bottom < ending ? [] : [endingPath(axis, ending, top)];
  return {
    bottom,
    height: bottom - top,
    marks: facts.map(({ kind, side, y }) => ({
      kind,
      side,
      x: axis + sway(y - 16),
      y: y - 18 - top,
    })),
    path: [root, rootlets, endings].flat().join(''),
    top,
  };
}

function endingPath(axis: number, end: number, top: number): string {
  return `M ${(axis + sway(end)).toFixed(1)} ${(end - top - 9).toFixed(1)} l -6 9 l 6 9 l 6 -9 Z`;
}

function firstPoints({ axis, ground, middle, treeHeight }: RootPage): ReadonlyArray<Point> {
  const start = treeHeight + 34;
  return bezierPoints(
    [
      { x: middle, y: ground - 26 },
      { x: middle, y: ground + 46 },
      { x: axis + sway(start), y: ground + 18 },
      { x: axis + sway(start), y: start },
    ],
    24,
  );
}

function indexFrom(points: ReadonlyArray<Point>, top: number): number {
  const index = points.findIndex(({ y }) => y >= top);
  return index === -1 ? points.length - 1 : index;
}

function pointsBetween(axis: number, start: number, end: number): ReadonlyArray<Point> {
  const points: Point[] = [];
  for (let y = start + ROOT_STEP; y < end; y += ROOT_STEP) {
    points.push({ x: axis + sway(y), y });
  }
  return [...points, { x: axis + sway(end), y: end }];
}

function raised(points: ReadonlyArray<Point>, top: number): ReadonlyArray<Point> {
  return points.map(({ x, y }) => ({ x, y: y - top }));
}

function rootLine(known: GrownRoot, page: RootPage): RootLine {
  const { axis, bottom, isWide, treeHeight, yearCount, years } = page;
  const drawnCount = known.yearTops.length + years.length;
  const isWhole = drawnCount === yearCount;
  const end = years.at(-1)?.labelMiddle ?? bottom;
  const full = isWide ? thicknesses.wide : thicknesses.narrow;
  const isFirst = known.thickness == null;
  const start = isFirst ? treeHeight + 34 : known.bottom - OVERLAP_STEPS * ROOT_STEP;
  const reached = [isFirst ? firstPoints(page) : [], pointsBetween(axis, start, end)].flat();
  const from = known.thickness ?? full;
  const to = full + (END_THICKNESS_IN_PIXELS - full) * (drawnCount / yearCount);
  return {
    ending: isWhole ? end : null,
    points: isWhole
      ? reached
      : [reached, pointsBetween(axis, end, bottom + OVERLAP_STEPS * ROOT_STEP)].flat(),
    thicknessAt: (index) => from + (to - from) * (index / (reached.length - 1)),
  };
}

function rootletPoints({ width, x, y }: MeasuredFact, axis: number): ReadonlyArray<Point> {
  const side = Math.sign(x - axis);
  const start = axis + sway(y - 16);
  return bezierPoints(
    [
      { x: start, y: y - 18 },
      { x: start + side * 2, y: y - 4 },
      { x: start + side * 10, y: y - 1 },
      { x: x - side * (width / 2 + 3), y },
    ],
    12,
  );
}

function sway(y: number): number {
  return Math.sin(y / 97) * 3.2 + Math.sin(y / 41 + 1.3) * 1.5;
}

type DrawnStretch = {
  bottom: number;
  height: number;
  marks: ReadonlyArray<FactMark>;
  path: string;
  top: number;
};

type FactMark = FactSigns & Point;

type FactSigns = { kind: FactKind; side: string };

export type GrownRoot = {
  bottom: number;
  stretches: ReadonlyArray<DrawnStretch>;
  thickness: number | null;
  yearTops: ReadonlyArray<number>;
};

export type MeasuredFact = FactMark & MeasuredWidth;

type MeasuredWidth = { width: number };

export type MeasuredYear = { facts: ReadonlyArray<MeasuredFact>; labelMiddle: number; top: number };

type RootLine = {
  ending: number | null;
  points: ReadonlyArray<Point>;
  thicknessAt: (index: number) => number;
};

export type RootPage = {
  axis: number;
  bottom: number;
  ground: number;
  isWide: boolean;
  middle: number;
  treeHeight: number;
  yearCount: number;
  years: ReadonlyArray<MeasuredYear>;
};

type StretchPart = { bottom: number; top: number; years: ReadonlyArray<MeasuredYear> };
