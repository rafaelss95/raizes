import type { Point } from '#source/client/motion/curves';
import type { NameRoom } from '#source/client/scenes/map/map-stage';
import type { PlaceGroup } from '#source/client/scenes/map/map-types';
import { textScale } from '#source/client/page/text-scale';
import { canvasContext, newCanvas } from '#source/client/scenes/camera/canvas-frame';
import { boldSerifFont } from '#source/client/scenes/camera/canvas-text';

const EDGE_IN_PIXELS = 4;
const NAME_HEIGHT_IN_PIXELS = 18;
const NAME_SIZE_IN_PIXELS = 13.5;
const TAP_REACH_IN_PIXELS = 22;
const widths = new Map<string, number>();

export function pinAt(pins: ReadonlyArray<MapPin>, { x, y }: Point): PlaceGroup | null {
  const named = pins.find(({ name }) => name != null && isWithin(name.bounds, { x, y }));
  if (named != null) {
    return named.group;
  }
  const distanceTo = ({ group }: MapPin): number => Math.hypot(group.x - x, group.y - y);
  const [nearest] = pins.toSorted((one, other) => distanceTo(one) - distanceTo(other));
  return nearest != null &&
    distanceTo(nearest) <= Math.max(TAP_REACH_IN_PIXELS, nearest.group.diameter / 2 + 4)
    ? nearest.group
    : null;
}

export function placedPins(
  groups: ReadonlyArray<PlaceGroup>,
  room: PinRoom,
): ReadonlyArray<MapPin> {
  const taken: Bounds[] = groups.map(({ diameter, x, y }) => ({
    bottom: y + diameter / 2,
    left: x - diameter / 2,
    right: x + diameter / 2,
    top: y - diameter / 2,
  }));
  return groups.map((group) => {
    const isChosen = room.litPlaceId != null && group.placeIds.includes(room.litPlaceId);
    const name = namePlace(group, { ...room, isChosen, taken });
    if (name != null) {
      taken.push(name.bounds);
    }
    return { group, isChosen, name };
  });
}

function areCrossing(one: Bounds, other: Bounds): boolean {
  return (
    one.left < other.right + 1 &&
    one.right > other.left - 1 &&
    one.top < other.bottom &&
    one.bottom > other.top
  );
}

function isWithin({ bottom, left, right, top }: Bounds, { x, y }: Point): boolean {
  return x >= left && x <= right && y >= top && y <= bottom;
}

function namePlace(
  { diameter, names, x, y }: PlaceGroup,
  { bottom, isChosen, taken, top, width }: NameSpace,
): PlacedName | null {
  const reach = diameter / 2 + (isChosen ? 11 : 6);
  for (const text of names) {
    const nameWidth = textWidth(text) + EDGE_IN_PIXELS;
    const corners = [
      [reach, -9],
      [-nameWidth / 2, reach - 2],
      [-reach - nameWidth, -9],
      [-nameWidth / 2, -reach - 16],
      [reach - 6, 6],
      [reach - 6, -26],
      [-reach - nameWidth + 6, 6],
      [-reach - nameWidth + 6, -26],
    ] as const;
    for (const [deltaX, deltaY] of corners) {
      const bounds = {
        bottom: y + deltaY + NAME_HEIGHT_IN_PIXELS * textScale(),
        left: x + deltaX,
        right: x + deltaX + nameWidth,
        top: y + deltaY,
      };
      const isInside =
        bounds.left >= EDGE_IN_PIXELS &&
        bounds.right <= width - EDGE_IN_PIXELS &&
        bounds.top >= top &&
        bounds.bottom <= bottom;
      if (isInside && !taken.some((other) => areCrossing(bounds, other))) {
        return { bounds, text };
      }
    }
  }
  return null;
}

function textWidth(text: string): number {
  const font = boldSerifFont(NAME_SIZE_IN_PIXELS * textScale());
  const key = `${font} ${text}`;
  const known = widths.get(key);
  if (known != null) {
    return known;
  }
  const context = canvasContext(newCanvas({ height: 1, width: 1 }));
  Object.assign(context, { font });
  const { width } = context.measureText(text);
  widths.set(key, width);
  return width;
}

type Bounds = { bottom: number; left: number; right: number; top: number };

export type MapPin = { group: PlaceGroup; isChosen: boolean; name: PlacedName | null };

type NamePlace = { isChosen: boolean; taken: ReadonlyArray<Bounds> };

type NameSpace = NamePlace & PinRoom;

type PinPlace = { litPlaceId: string | null; width: number };

type PinRoom = NameRoom & PinPlace;

type PlacedName = { bounds: Bounds; text: string };
