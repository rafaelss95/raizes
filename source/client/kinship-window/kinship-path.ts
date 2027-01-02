import type { PathStep } from '#source/client/family/kinship-path';
import type { PathLink } from '#source/client/family/proven-path';
import { Heading } from '#source/client/family/kinship-path';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { greatest, least } from '#source/domain/extremes';

const layout = {
  aboveSibling: 46,
  aboveTurn: 42,
  belowLast: 78,
  levelHeight: 112,
  margin: 34,
  siblingMargin: 58,
  widestColumn: 132,
};
const HALF = 0.5;
const levelChanges = {
  [Heading.DOWN]: 1,
  [Heading.PARTNER]: 0,
  [Heading.SIBLING]: 0,
  [Heading.UP]: -1,
} satisfies Record<Heading, number>;

export function kinshipPath(steps: ReadonlyArray<PathStep>, width: number): KinshipPath {
  const cells = pathCells(steps);
  const columnCount = lastColumn(cells) + 1;
  const stepX = Math.min(layout.widestColumn, width / columnCount);
  const levels = cells.map(({ level }) => level);
  const top = least(levels);
  const hasSiblings = steps.some(({ heading }) => heading === Heading.SIBLING);
  const margin = hasSiblings ? layout.siblingMargin : layout.margin;
  const start = (width - stepX * columnCount) * HALF;
  const points = cells.map(({ column, level, step }) => ({
    step,
    x: start + stepX * (column + HALF),
    y: (level - top) * layout.levelHeight + margin,
  }));
  return {
    height: (greatest(levels) - top) * layout.levelHeight + margin + layout.belowLast,
    points,
    stepX,
    strokes: [linkStrokes(points), coupleStrokes(points, stepX)].flat(),
    width,
  };
}

export function pathLinks(steps: ReadonlyArray<PathStep>): ReadonlyArray<PathLink> {
  return steps.slice(1).flatMap((step, index) => {
    const before = steps[index];
    return before == null ? [] : (linkOf(before, step) ?? []);
  });
}

function linkOf(before: PathStep, { heading, id }: PathStep): PathLink | null {
  switch (heading) {
    case Heading.DOWN:
      return { childId: id, parentId: before.id };
    case Heading.PARTNER:
    case Heading.SIBLING:
      return null;
    case Heading.UP:
      return { childId: before.id, parentId: id };
    case null:
      return null;
  }
}

function pathCells(steps: ReadonlyArray<PathStep>): ReadonlyArray<PathCell> {
  let column = 0;
  let level = 0;
  return steps.map((step, index) => {
    const next = steps[index + 1]?.heading;
    column += isBeside(step.heading) ? 1 : 0;
    level += levelChange(step.heading);
    const isTurning =
      (step.heading === Heading.UP && next === Heading.DOWN) ||
      (step.heading === Heading.DOWN && next === Heading.UP);
    const cell = { column: isTurning ? column + HALF : column, level, step };
    column += isTurning ? 1 : 0;
    return { ...cell, lastColumn: column };
  });
}

function coupleStrokes(points: ReadonlyArray<PathPoint>, stepX: number): ReadonlyArray<Stroke> {
  return points.flatMap(({ step, x, y }, index) =>
    step.spouse == null
      ? []
      : [
          {
            isReversed: false,
            isWeak: false,
            line: `M ${x - stepX * HALF} ${y} H ${x + stepX * HALF}`,
            step: index,
          },
        ],
  );
}

function isBeside(heading: Heading | null): boolean {
  return heading === Heading.PARTNER || heading === Heading.SIBLING;
}

function lastColumn(cells: ReadonlyArray<PathCell>): number {
  return cells.at(-1)?.lastColumn ?? 0;
}

function levelChange(heading: Heading | null): number {
  return heading == null ? 0 : levelChanges[heading];
}

function linkStroke(before: PathPoint, point: PathPoint): LinkShape {
  const { x, y } = point;
  const isSibling = point.step.heading === Heading.SIBLING;
  if (isSibling) {
    const top = String(y - layout.aboveSibling);
    const line = `M ${before.x} ${y} V ${top} H ${x} V ${y}`;
    return { isReversed: false, line };
  }
  if (y === before.y) {
    return { isReversed: false, line: `M ${before.x} ${y} H ${x}` };
  }
  const isReversed = y < before.y;
  const [above, below] = isReversed ? [point, before] : [before, point];
  const fold = String(below.y - layout.aboveTurn);
  const start = `M ${above.x} ${above.y}`;
  return { isReversed, line: `${start} V ${fold} H ${below.x} V ${below.y}` };
}

function linkStrokes(points: ReadonlyArray<PathPoint>): ReadonlyArray<Stroke> {
  return points.slice(1).flatMap((point, index) => {
    const before = points[index];
    if (before == null) {
      return [];
    }
    const link = linkOf(before.step, point.step);
    const isWeak = link != null && isWeakLinkBetween(link.parentId, link.childId);
    return [{ ...linkStroke(before, point), isWeak, step: index }];
  });
}

export type KinshipPath = {
  height: number;
  points: ReadonlyArray<PathPoint>;
  stepX: number;
  strokes: ReadonlyArray<Stroke>;
  width: number;
};

type LinkShape = { isReversed: boolean; line: string };

type PathCell = { column: number; lastColumn: number; level: number; step: PathStep };

export type PathPoint = { step: PathStep; x: number; y: number };

type Stroke = { isReversed: boolean; isWeak: boolean; line: string; step: number };
