import { clamp } from '#source/client/motion/easing';

const MARGIN_IN_PIXELS = 10;

export function menuPosition(point: Place, menu: Area, screen: Area): MenuPosition {
  const { x, y } = point;
  const left =
    x + menu.width + MARGIN_IN_PIXELS > screen.width
      ? Math.max(MARGIN_IN_PIXELS, x - menu.width)
      : x;
  const above = Math.min(y - menu.height, screen.height - menu.height - MARGIN_IN_PIXELS);
  const top =
    y + menu.height + MARGIN_IN_PIXELS <= screen.height ? y : Math.max(MARGIN_IN_PIXELS, above);
  const origin = { x: clamp(x - left, 0, menu.width), y: clamp(y - top, 0, menu.height) };
  return { left: `${left}px`, top: `${top}px`, transformOrigin: `${origin.x}px ${origin.y}px` };
}

type Area = { height: number; width: number };

type MenuPosition = { left: string; top: string; transformOrigin: string };

export type Place = { x: number; y: number };
