import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Point } from '#source/client/motion/curves';

const NUMBER_PATTERN = /-?(?:\d*\.\d+|\d+)/gu;
const STEP_PATTERN = /(?<command>[Mclmz])(?<numbers>[^Mclmz]*)/gu;
const origin: Point = { x: 0, y: 0 };
const START_COMMAND = 'M';
const pointCounts = new Map([['c', 3]]);

export function outlinePoints(outline: string): ReadonlyArray<Point> {
  const points: Point[] = [];
  let place = origin;
  let start = origin;
  for (const { groups = {} } of outline.matchAll(STEP_PATTERN)) {
    const { command = '', numbers = '' } = groups;
    const moves = pairsIn(numbers);
    if (moves.length === 0) {
      place = start;
      continue;
    }
    const first = command === START_COMMAND ? origin : place;
    const reached = pointsFrom(first, moves, pointCounts.get(command) ?? 1);
    points.push(...reached);
    place = reached.at(-1) ?? place;
    start = command.toLowerCase() === 'm' ? place : start;
  }
  return points;
}

function pairsIn(numbers: string): ReadonlyArray<Point> {
  const values = (numbers.match(NUMBER_PATTERN) ?? []).map((text) => numberFrom(text));
  const pairs: Point[] = [];
  for (let index = 0; index < values.length; index += 2) {
    pairs.push({ x: values[index] ?? 0, y: values[index + 1] ?? 0 });
  }
  return pairs;
}

function pointsFrom(
  first: Point,
  moves: ReadonlyArray<Point>,
  pointCount: number,
): ReadonlyArray<Point> {
  const points: Point[] = [];
  let place = first;
  for (const [index, move] of moves.entries()) {
    const point = { x: place.x + move.x, y: place.y + move.y };
    points.push(point);
    place = (index + 1) % pointCount === 0 ? point : place;
  }
  return points;
}
