import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { placeAt } from '#source/client/scenes/journey/journey-places';
import {
  curveBetween,
  isSamePlaceOrState,
  kilometersBetween,
  latitudeAt,
  placeOf,
  placePoint,
  pointOnCurve,
  projected,
} from '#source/client/scenes/journey/map-geometry';
import outlines from '#source/client/scenes/journey/outlines.json';
import {
  areaOutline,
  ringPositions,
  worldOutline,
  WorldOutline,
} from '#source/client/scenes/journey/world-outlines';
import { MissingFamilyError } from '#source/errors/missing-family-error';
import { sceneFamily } from '#tests/support/scene-family';

beforeEach(() => setFamily(sceneFamily));

test('measures the distance between two positions', () => {
  expect(kilometersBetween([0, 0], [0, 180])).toBeCloseTo(20_015, 0);
  expect(kilometersBetween([10, 20], [10, 20])).toBe(0);
});

test('draws the north at the top', () => {
  expect(projected([0, 30]).y).toBeCloseTo(0);
  expect(projected([10, 30]).y).toBeLessThan(0);
  expect(placePoint('harbor').x).toBeCloseTo(-38);
  expect(latitudeAt(projected([-23, 10]).y)).toBeCloseTo(-23);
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
  expect(ringPositions('100,0 50,0')).toStrictEqual([
    [0, 1],
    [0, 1.5],
  ]);
  expect(ringPositions('0,9000')).toStrictEqual([[80, 0]]);
});

test('closes the outline of a land, and leaves a border open', () => {
  const [firstRing = ''] = worldOutline(WorldOutline.PORTUGAL).split('M').slice(1);
  const points = firstRing.split('L');
  const [start] = points;
  expect(points.at(-1)).toBe(start);
  const [border = ''] = worldOutline(WorldOutline.STATES).split('M').slice(1);
  const borderPoints = border.split('L');
  const [borderStart] = borderPoints;
  expect(borderPoints.at(-1)).not.toBe(borderStart);
  expect(areaOutline('nowhere')).toBe('');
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

test('keeps each land in one piece, also at the edge of the map', () => {
  const starts = worldOutline(WorldOutline.LAND).match(/M/gu);
  expect(starts).toHaveLength(outlines[WorldOutline.LAND].length);
});
