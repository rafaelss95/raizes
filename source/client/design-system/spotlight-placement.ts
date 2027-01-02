const GAP_IN_PIXELS = 16;
const HALF = 0.5;
const LIGHT_MARGIN_IN_PIXELS = 6;
const POINTER_INSET_IN_PIXELS = 24;
const SAME_PLACE_IN_PIXELS = 0.5;
const SCREEN_EDGE_IN_PIXELS = 4;
const SETTLE_TIME_IN_MILLISECONDS = 90;

export enum NoteSide {
  ABOVE = 'above',
  BELOW = 'below',
  BESIDE = 'beside',
  OVER = 'over',
}

export function approachedBox(box: ScreenBox, goal: ScreenBox, elapsed: number): ScreenBox {
  const share = 1 - Math.exp(-elapsed / SETTLE_TIME_IN_MILLISECONDS);
  const moved = (from: number, to: number): number => from + (to - from) * share;
  const next = {
    bottom: moved(box.bottom, goal.bottom),
    left: moved(box.left, goal.left),
    right: moved(box.right, goal.right),
    top: moved(box.top, goal.top),
  };
  return isSameBox(next, goal) ? goal : next;
}

export function isInsideBox({ bottom, left, right, top }: ScreenBox, outer: ScreenBox): boolean {
  return left >= outer.left && right <= outer.right && top >= outer.top && bottom <= outer.bottom;
}

export function lightBox({ bottom, left, right, top }: ScreenBox, screen: Size): ScreenBox {
  const farthest = {
    bottom: screen.height - SCREEN_EDGE_IN_PIXELS,
    right: screen.width - SCREEN_EDGE_IN_PIXELS,
  };
  return {
    bottom: between(bottom + LIGHT_MARGIN_IN_PIXELS, SCREEN_EDGE_IN_PIXELS, farthest.bottom),
    left: between(left - LIGHT_MARGIN_IN_PIXELS, SCREEN_EDGE_IN_PIXELS, farthest.right),
    right: between(right + LIGHT_MARGIN_IN_PIXELS, SCREEN_EDGE_IN_PIXELS, farthest.right),
    top: between(top - LIGHT_MARGIN_IN_PIXELS, SCREEN_EDGE_IN_PIXELS, farthest.bottom),
  };
}

export function notePlace({ area, light, note }: NoteSpace): NotePlace {
  const middle = { x: (light.left + light.right) * HALF, y: (light.top + light.bottom) * HALF };
  const left = between(middle.x - note.width * HALF, area.left, area.right - note.width);
  const top = between(middle.y - note.height * HALF, area.top, area.bottom - note.height);
  const pointer = between(
    middle.x - left,
    POINTER_INSET_IN_PIXELS,
    note.width - POINTER_INSET_IN_PIXELS,
  );
  const below = light.bottom + GAP_IN_PIXELS;
  const above = light.top - GAP_IN_PIXELS - note.height;
  const after = light.right + GAP_IN_PIXELS;
  const before = light.left - GAP_IN_PIXELS - note.width;
  if (below + note.height <= area.bottom) {
    return { left, pointer, side: NoteSide.BELOW, top: below };
  } else if (above >= area.top) {
    return { left, pointer, side: NoteSide.ABOVE, top: above };
  } else if (after + note.width <= area.right) {
    return { left: after, pointer, side: NoteSide.BESIDE, top };
  } else if (before >= area.left) {
    return { left: before, pointer, side: NoteSide.BESIDE, top };
  }
  const isLightHigh = middle.y < (area.top + area.bottom) * HALF;
  const farTop = isLightHigh ? area.bottom - note.height : area.top;
  return { left, pointer, side: NoteSide.OVER, top: farTop };
}

function isSameBox(one: ScreenBox, other: ScreenBox): boolean {
  return (
    Math.max(
      Math.abs(one.bottom - other.bottom),
      Math.abs(one.left - other.left),
      Math.abs(one.right - other.right),
      Math.abs(one.top - other.top),
    ) < SAME_PLACE_IN_PIXELS
  );
}

export function isSameNotePlace(one: NotePlace | null, other: NotePlace): boolean {
  return (
    one?.left === other.left &&
    one.pointer === other.pointer &&
    one.side === other.side &&
    one.top === other.top
  );
}

function between(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

export type NotePlace = { left: number; pointer: number; side: NoteSide; top: number };

type NoteSpace = { area: ScreenBox; light: ScreenBox; note: Size };

export type ScreenBox = { bottom: number; left: number; right: number; top: number };

type Size = { height: number; width: number };
