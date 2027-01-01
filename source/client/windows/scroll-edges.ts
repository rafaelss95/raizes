const EDGE_TOLERANCE_IN_PIXELS = 1;

export enum ScrollAxis {
  HORIZONTAL = 'horizontal',
  VERTICAL = 'vertical',
}

export function isPastEdge(distance: number, area: ScrollArea): boolean {
  const isAtStart = area.position <= 0;
  const isAtEnd = area.position + area.visibleSize >= area.contentSize - EDGE_TOLERANCE_IN_PIXELS;
  return (distance < 0 && isAtStart) || (distance > 0 && isAtEnd);
}

export function isScrollable(overflow: string, area: ScrollArea): boolean {
  return (
    (overflow === 'auto' || overflow === 'scroll') &&
    area.contentSize > area.visibleSize + EDGE_TOLERANCE_IN_PIXELS
  );
}

export function scrollAxis(distance: ScrollDistance): ScrollAxis {
  return Math.abs(distance.vertical) >= Math.abs(distance.horizontal)
    ? ScrollAxis.VERTICAL
    : ScrollAxis.HORIZONTAL;
}

export type ScrollArea = { contentSize: number; position: number; visibleSize: number };

export type ScrollDistance = { horizontal: number; vertical: number };
