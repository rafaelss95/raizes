const MARGIN_IN_PIXELS = 10;

export function pointMenuPlace(point: ScreenPoint, menu: Area, screen: Area): PointMenuPlace {
  const { x, y } = point;
  const left =
    x + menu.width + MARGIN_IN_PIXELS > screen.width
      ? Math.max(MARGIN_IN_PIXELS, x - menu.width)
      : x;
  const above = Math.min(y - menu.height, screen.height - menu.height - MARGIN_IN_PIXELS);
  const top =
    y + menu.height + MARGIN_IN_PIXELS <= screen.height ? y : Math.max(MARGIN_IN_PIXELS, above);
  const origin = { x: within(x - left, menu.width), y: within(y - top, menu.height) };
  return { left, origin, top };
}

function within(value: number, maximum: number): number {
  return Math.max(0, Math.min(maximum, value));
}

type Area = { height: number; width: number };

type PointMenuPlace = { left: number; origin: ScreenPoint; top: number };

export type ScreenPoint = { x: number; y: number };
