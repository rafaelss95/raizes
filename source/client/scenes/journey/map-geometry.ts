import { geoDistance, geoMercator } from 'd3-geo';
import type { Place } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import { family } from '#source/client/family/family-store';
import { MissingFamilyError } from '#source/errors/missing-family-error';

const DEGREES_PER_RADIAN = 180 / Math.PI;
const EARTH_IN_KILOMETERS = 6371;
export const worldProjection = geoMercator()
  .scale(DEGREES_PER_RADIAN)
  .translate([0, 0])
  .precision(0);

export function curveBetween(start: Point, end: Point): MapCurve {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const side = deltaY > 0 ? 1 : -1;
  return {
    control: {
      x: (start.x + end.x) / 2 - side * deltaY * 0.2,
      y: (start.y + end.y) / 2 + side * deltaX * 0.2,
    },
    distance: Math.hypot(deltaX, deltaY),
    end,
    start,
  };
}

export function isSamePlaceOrState(first: string, second: string): boolean {
  return placeOf(second).insideOf === first || placeOf(first).insideOf === second;
}

export function kilometersBetween(
  [firstLatitude, firstLongitude]: Position,
  [secondLatitude, secondLongitude]: Position,
): number {
  const radians = geoDistance([firstLongitude, firstLatitude], [secondLongitude, secondLatitude]);
  return radians * EARTH_IN_KILOMETERS;
}

export function latitudeAt(y: number): number {
  const [, latitude = 0] = worldProjection.invert?.([0, y]) ?? [];
  return latitude;
}

export function placeOf(placeId: string): Place {
  const place = family().places[placeId];
  if (place == null) {
    throw new MissingFamilyError('The family has no place with this identifier');
  }
  return place;
}

export function placePoint(placeId: string): Point {
  return projected(placeOf(placeId).position);
}

export function pointOnCurve({ control, end, start }: Curve, share: number): Point {
  const rest = 1 - share;
  const along = (axis: keyof Point): number =>
    rest * rest * start[axis] + 2 * rest * share * control[axis] + share * share * end[axis];
  return { x: along('x'), y: along('y') };
}

export function projected([latitude, longitude]: Position): Point {
  const [x = 0, y = 0] = worldProjection([longitude, latitude]) ?? [];
  return { x, y };
}

export type Curve = { control: Point; end: Point; start: Point };

export type MapCurve = { control: Point; distance: number; end: Point; start: Point };

export type Position = readonly [number, number];
