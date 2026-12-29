import type { Place } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import { family } from '#source/client/family/family-store';
import { MissingFamilyError } from '#source/errors/missing-family-error';

const EARTH_DIAMETER_IN_KILOMETERS = 12_742;
const RADIANS_PER_DEGREE = Math.PI / 180;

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
  const halfLatitude = ((secondLatitude - firstLatitude) * RADIANS_PER_DEGREE) / 2;
  const halfLongitude = ((secondLongitude - firstLongitude) * RADIANS_PER_DEGREE) / 2;
  const height =
    Math.sin(halfLatitude) ** 2 +
    Math.cos(firstLatitude * RADIANS_PER_DEGREE) *
      Math.cos(secondLatitude * RADIANS_PER_DEGREE) *
      Math.sin(halfLongitude) ** 2;
  return EARTH_DIAMETER_IN_KILOMETERS * Math.asin(Math.sqrt(height));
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
  const height = Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360));
  return { x: longitude, y: (-height * 180) / Math.PI };
}

export type Curve = { control: Point; end: Point; start: Point };

export type MapCurve = { control: Point; distance: number; end: Point; start: Point };

export type Position = readonly [number, number];
