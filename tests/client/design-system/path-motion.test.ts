import { expect, test } from 'vitest';
import { figureMotion, lineMotion } from '#source/client/design-system/path-motion';

const people = ['first', 'middle', 'last'];

test('draws a line from the end it comes from', () => {
  const line = { isDashed: false, step: 0 };
  const forward = lineMotion({ ...line, isReversed: false });
  const backward = lineMotion({ ...line, isReversed: true });
  expect(forward.initial).toStrictEqual({ pathLength: 0, pathOffset: 0 });
  expect(backward.initial).toStrictEqual({ pathLength: 0, pathOffset: 1 });
  expect(backward.animate).toStrictEqual(forward.animate);
});

test('only brings out a dashed line, so that it keeps its dashes', () => {
  const { animate, initial } = lineMotion({ isDashed: true, isReversed: true, step: 0 });
  expect(initial).toStrictEqual({ opacity: 0 });
  expect(animate).toStrictEqual({ opacity: 1 });
});

test('follows the way, one step after the other', () => {
  const delays = people.map((_name, step) => figureMotion({ isEnd: false, step }).transition.delay);
  expect(delays).toStrictEqual(delays.toSorted((one, other) => Number(one) - Number(other)));
  expect(new Set(delays).size).toBe(delays.length);
});

test('lets only the two ends glow', () => {
  expect(figureMotion({ isEnd: true, step: 0 }).initial).toHaveProperty('--path-glow', 0);
  expect(figureMotion({ isEnd: false, step: 0 }).initial).toHaveProperty('--path-glow', 1);
});
