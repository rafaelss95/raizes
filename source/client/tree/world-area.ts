import type { Point } from '#source/client/motion/curves';
import { viewportElement } from '#source/client/page/areas';
import { viewTransform } from '#source/client/tree/layout-store';
import { greatest, least } from '#source/domain/extremes';

export const MARGIN_IN_PIXELS = 160;

export function areaOf(points: ReadonlyArray<Point>): WorldArea {
  const across = points.map(({ x }) => x);
  const verticals = points.map(({ y }) => y);
  return {
    bottom: Math.round(greatest(verticals)),
    left: Math.round(least(across)),
    right: Math.round(greatest(across)),
    top: Math.round(least(verticals)),
  };
}

export function areaOnScreen(): WorldArea {
  const { height, width } = viewportElement().getBoundingClientRect();
  const { scale, x, y } = viewTransform;
  return {
    bottom: (height - y) / scale + MARGIN_IN_PIXELS,
    left: -x / scale - MARGIN_IN_PIXELS,
    right: (width - x) / scale + MARGIN_IN_PIXELS,
    top: -y / scale - MARGIN_IN_PIXELS,
  };
}

export function isInArea(area: WorldArea | null, points: ReadonlyArray<Point>): boolean {
  if (area == null) {
    return true;
  }
  const across = points.map(({ x }) => x);
  const verticals = points.map(({ y }) => y);
  return (
    greatest(across) >= area.left &&
    least(across) <= area.right &&
    greatest(verticals) >= area.top &&
    least(verticals) <= area.bottom
  );
}

export type WorldArea = { bottom: number; left: number; right: number; top: number };
