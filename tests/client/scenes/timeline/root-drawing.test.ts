import { expect, test } from 'vitest';
import type { MeasuredYear, RootPage } from '#source/client/scenes/timeline/root-drawing';
import { grownRoot, ungrownRoot } from '#source/client/scenes/timeline/root-drawing';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';

const FIRST_TOP = 410;
const YEAR_COUNT = 30;
const YEAR_HEIGHT_IN_PIXELS = 200;
const years = Array.from({ length: YEAR_COUNT }, (_empty, index) => measuredYear(index));

test('splits the root in stretches that touch each other', () => {
  const { stretches } = grownRoot(ungrownRoot, pageWith(0, YEAR_COUNT));
  expect(stretches.map(({ bottom, top }) => [top, bottom])).toStrictEqual([
    [0, 2410],
    [2410, 4410],
    [4410, 6410],
  ]);
});

test('keeps what is drawn when the list grows', () => {
  const first = grownRoot(ungrownRoot, pageWith(0, 20));
  const second = grownRoot(first, pageWith(20, YEAR_COUNT));
  expect(second.stretches.slice(0, 2)).toStrictEqual(first.stretches);
  const [kept] = first.stretches;
  const [stretch] = second.stretches;
  expect(stretch).toBe(kept);
  expect(second.yearTops).toStrictEqual(years.map(({ top }) => top));
});

test('goes on with the thickness where it stopped', () => {
  const first = grownRoot(ungrownRoot, pageWith(0, 20));
  const whole = grownRoot(first, pageWith(20, YEAR_COUNT));
  expect(first.thickness).toBeLessThan(11);
  expect(whole.thickness).toBeCloseTo(2);
});

test('closes the root only under the last year', () => {
  const first = grownRoot(ungrownRoot, pageWith(0, 20));
  const whole = grownRoot(first, pageWith(20, YEAR_COUNT));
  const isClosed = whole.stretches.map(({ path }) => path.includes('l -6 9 l 6 9'));
  expect(isClosed).toStrictEqual([false, false, true]);
});

test('puts each mark level with the face of its fact', () => {
  const { stretches } = grownRoot(ungrownRoot, pageWith(0, YEAR_COUNT));
  const levels = stretches.flatMap(({ marks, top }) => marks.map(({ y }) => top + y));
  expect(levels).toStrictEqual(years.flatMap(({ facts }) => facts.map(({ y }) => y)));
});

test('puts each mark inside its stretch', () => {
  const { stretches } = grownRoot(ungrownRoot, pageWith(0, YEAR_COUNT));
  const rooms = stretches.flatMap(({ height, marks }) =>
    marks.map(({ y }) => Math.min(y, height - y)),
  );
  expect(rooms).toHaveLength(YEAR_COUNT);
  expect(Math.min(...rooms)).toBeGreaterThan(0);
});

function measuredYear(index: number): MeasuredYear {
  const top = FIRST_TOP + index * YEAR_HEIGHT_IN_PIXELS;
  return {
    facts: [{ kind: FactKind.BIRTH, side: 'father', width: 44, x: 150, y: top + 60 }],
    labelMiddle: top + 60,
    top,
  };
}

function pageWith(first: number, next: number): RootPage {
  return {
    axis: 84,
    bottom: FIRST_TOP + next * YEAR_HEIGHT_IN_PIXELS,
    ground: 284,
    isWide: false,
    middle: 195,
    treeHeight: 350,
    yearCount: YEAR_COUNT,
    years: years.slice(first, next),
  };
}
