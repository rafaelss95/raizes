import { expect, test } from 'vitest';
import { areaOf, isInArea } from '#source/client/tree/world-area';
import { placeAt } from '#tests/client/scenes/fakes/place';

const area = { bottom: 100, left: 0, right: 100, top: 0 };

test('has everything inside when there is no area', () =>
  expect(isInArea(null, [placeAt(900, 900)])).toBe(true));

test.each([
  { isInside: true, points: [placeAt(50, 50)] },
  { isInside: true, points: [placeAt(-50, 50), placeAt(150, 50)] },
  { isInside: false, points: [placeAt(150, 50)] },
  { isInside: false, points: [placeAt(50, -1)] },
])('tells whether a line crosses the area', ({ isInside, points }) =>
  expect(isInArea(area, points)).toBe(isInside),
);

test('gives the sides of what is drawn in whole pixels', () =>
  expect(areaOf([placeAt(10.4, 90), placeAt(-5, 20.6)])).toStrictEqual({
    bottom: 90,
    left: -5,
    right: 10,
    top: 21,
  }));
