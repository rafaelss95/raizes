import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Point } from '#source/client/motion/curves';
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
const areaPaths = new Map<string, Path2D>();
const worldPaths = new Map<WorldOutline, Path2D>();

export function areaPath(area: string): Path2D {
  const path = areaPaths.get(area) ?? newPath(family().mapAreas[area] ?? [], true);
  areaPaths.set(area, path);
  return path;
}

export function ringPoints(ring: string): ReadonlyArray<Point> {
  let latitude = 0;
  let longitude = 0;
  return ring.split(' ').map((pair) => {
    const [deltaX, deltaY] = pair.split(',');
    longitude += numberFrom(deltaX);
    latitude += numberFrom(deltaY);
    const bounded = clamp(latitude / UNITS_PER_DEGREE, -FARTHEST_LATITUDE, FARTHEST_LATITUDE);
    return projected([bounded, longitude / UNITS_PER_DEGREE]);
  });
}

export function worldPath(outline: WorldOutline): Path2D {
  const isClosed = outline !== WorldOutline.BORDERS && outline !== WorldOutline.STATES;
  const path = worldPaths.get(outline) ?? newPath(outlines[outline], isClosed);
  worldPaths.set(outline, path);
  return path;
}

function newPath(rings: ReadonlyArray<string>, isClosed: boolean): Path2D {
  const path = new Path2D();
  for (const ring of rings) {
    for (const [index, { x, y }] of ringPoints(ring).entries()) {
      if (index === 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }
    if (isClosed) {
      path.closePath();
    }
  }
  return path;
}
