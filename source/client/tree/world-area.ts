import type { Point } from '#source/client/motion/curves';
import { viewportElement } from '#source/client/page/areas';
import { viewTransform } from '#source/client/tree/layout-store';

export const MARGIN_IN_PIXELS = 160;

export function areaAttribute(points: ReadonlyArray<Point>): string {
  const across = points.map(({ x }) => x);
  const verticals = points.map(({ y }) => y);
  const sides = [
    Math.min(...across),
    Math.min(...verticals),
    Math.max(...across),
    Math.max(...verticals),
  ];
  return `data-area="${sides.map((side) => Math.round(side)).join(' ')}"`;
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
    Math.max(...across) >= area.left &&
    Math.min(...across) <= area.right &&
    Math.max(...verticals) >= area.top &&
    Math.min(...verticals) <= area.bottom
  );
}

export type WorldArea = { bottom: number; left: number; right: number; top: number };
