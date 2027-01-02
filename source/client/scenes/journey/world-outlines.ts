import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { geoPath, geoTransform } from 'd3-geo';
import type { Position } from '#source/client/scenes/journey/map-geometry';
import { family } from '#source/client/family/family-store';
import { clamp } from '#source/client/motion/easing';
import { projected } from '#source/client/scenes/journey/map-geometry';
import outlines from '#source/client/scenes/journey/outlines.json';

const FARTHEST_LATITUDE = 80;
const UNITS_PER_DEGREE = 100;

export enum WorldOutline {
  BORDERS = 'borders',
  BRAZIL = 'brazil',
  LAND = 'land',
  PORTUGAL = 'portugal',
  STATES = 'states',
}

const areaOutlines = new Map<string, string>();
const flatMap = geoTransform({
  point(longitude, latitude) {
    const { x, y } = projected([latitude, longitude]);
    this.stream.point(x, y);
  },
});
const draw = geoPath(flatMap).digits(5);
const worldOutlines = new Map<WorldOutline, string>();

export function areaOutline(area: string): string {
  const outline = areaOutlines.get(area) ?? outlineOf(family().mapAreas[area] ?? [], true);
  areaOutlines.set(area, outline);
  return outline;
}

export function ringPositions(ring: string): ReadonlyArray<Position> {
  let latitude = 0;
  let longitude = 0;
  return ring.split(' ').map((pair) => {
    const [deltaX, deltaY] = pair.split(',');
    longitude += numberFrom(deltaX);
    latitude += numberFrom(deltaY);
    const bounded = clamp(latitude / UNITS_PER_DEGREE, -FARTHEST_LATITUDE, FARTHEST_LATITUDE);
    return [bounded, longitude / UNITS_PER_DEGREE];
  });
}

export function worldOutline(name: WorldOutline): string {
  const isClosed = name !== WorldOutline.BORDERS && name !== WorldOutline.STATES;
  const outline = worldOutlines.get(name) ?? outlineOf(outlines[name], isClosed);
  worldOutlines.set(name, outline);
  return outline;
}

function outlineOf(rings: ReadonlyArray<string>, isClosed: boolean): string {
  const lines = rings.map((ring) => {
    const points = ringPositions(ring).map(([latitude, longitude]) => [longitude, latitude]);
    return isClosed ? [points, points.slice(0, 1)].flat() : points;
  });
  return draw({ coordinates: lines, type: 'MultiLineString' }) ?? '';
}
