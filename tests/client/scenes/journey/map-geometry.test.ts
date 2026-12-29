import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { placeAt } from '#source/client/scenes/journey/journey-places';
import {
  curveBetween,
  isSamePlaceOrState,
  kilometersBetween,
  placeOf,
  placePoint,
  pointOnCurve,
  projected,
} from '#source/client/scenes/journey/map-geometry';
import { ringPoints } from '#source/client/scenes/journey/outline-paths';
import { MissingFamilyError } from '#source/errors/missing-family-error';
import { sceneFamily } from '#tests/support/scene-family';

beforeEach(() => {
  setFamily(sceneFamily);
});

test('measures the distance between two positions', () => {
  expect(kilometersBetween([0, 0], [0, 180])).toBeCloseTo(20_015, 0);
  expect(kilometersBetween([10, 20], [10, 20])).toBe(0);
});

test('draws the north at the top', () => {
  expect(projected([0, 30]).y).toBeCloseTo(0);
  expect(projected([10, 30]).y).toBeLessThan(0);
  expect(placePoint('harbor').x).toBe(-38);
});

test('bends the way between two places', () => {
  const curve = curveBetween({ x: 0, y: 0 }, { x: 10, y: 0 });
  expect(curve.distance).toBe(10);
  expect(pointOnCurve(curve, 0)).toStrictEqual({ x: 0, y: 0 });
  expect(pointOnCurve(curve, 1)).toStrictEqual({ x: 10, y: 0 });
  expect(pointOnCurve(curve, 0.5)).toStrictEqual({ x: 5, y: -1 });
  expect(curveBetween({ x: 0, y: 0 }, { x: 0, y: 10 }).control).toStrictEqual({ x: -2, y: 5 });
});

test('knows a city inside its state', () => {
  expect(isSamePlaceOrState('shore', 'valley')).toBe(true);
  expect(isSamePlaceOrState('valley', 'shore')).toBe(true);
  expect(isSamePlaceOrState('valley', 'harbor')).toBe(false);
  expect(() => placeOf('nowhere')).toThrow(MissingFamilyError);
});

test('reads the steps of an outline', () => {
  expect(ringPoints('100,0 50,0').map(({ x }) => x)).toStrictEqual([1, 1.5]);
  const [bounded] = ringPoints('0,9000');
  expect(bounded).toStrictEqual(projected([80, 0]));
});

test('chooses the place next to the finger', () => {
  const groups = [
    { appearance: 1, otherPlaceIds: [], placeId: 'harbor', x: 0, y: 0 },
    { appearance: 1, otherPlaceIds: [], placeId: 'valley', x: 30, y: 0 },
  ];
  expect(placeAt(groups, { x: 25, y: 8 })).toBe('valley');
  expect(placeAt(groups, { x: 200, y: 8 })).toBeNull();
  expect(placeAt([], { x: 0, y: 0 })).toBeNull();
});
