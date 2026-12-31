import type { Point } from '#source/client/motion/curves';
import type { CanvasFrame } from '#source/client/scenes/camera/canvas-frame';
import type { PlaceGroup } from '#source/client/scenes/map/map-types';
import { elementOf } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { boldSerifFont } from '#source/client/scenes/camera/canvas-text';
import { sideColor } from '#source/client/scenes/map/map-people';
import { mapCopy } from '#source/client/texts/map-texts';

const EDGE_IN_PIXELS = 4;
const NAME_HEIGHT_IN_PIXELS = 18;
const nameBounds = new Map<string, Bounds>();
const pins = new Map<string, HTMLButtonElement>();

export function pinWithNameAt({ x, y }: Point): string | null {
  const [found = null] =
    [...nameBounds].find(
      ([, { bottom, left, right, top }]) => x >= left && x <= right && y >= top && y <= bottom,
    ) ?? [];
  return found;
}

export function placePins(
  frame: CanvasFrame,
  groups: ReadonlyArray<PlaceGroup>,
  look: PinLook,
): void {
  const layer = elementOf('map-pins', HTMLElement);
  const taken: Bounds[] = groups.map(({ diameter, x, y }) => ({
    bottom: y + diameter / 2,
    left: x - diameter / 2,
    right: x + diameter / 2,
    top: y - diameter / 2,
  }));
  const { context } = frame;
  context.font = boldSerifFont(13.5 * textScale());
  nameBounds.clear();
  for (const group of groups) {
    const pin = pins.get(group.key) ?? newPin(group.key);
    if (pin.parentElement !== layer) {
      layer.append(pin);
    }
    const name = namePlace(frame, group, { ...look, taken });
    if (name != null) {
      taken.push(name.bounds);
      nameBounds.set(group.key, name.bounds);
    }
    dressPin(pin, group, { name, ...look });
  }
  const shownKeys = new Set(groups.map(({ key }) => key));
  for (const [key, pin] of pins) {
    if (shownKeys.has(key)) {
      continue;
    }
    pin.remove();
    pins.delete(key);
  }
}

function dressPin(
  pin: HTMLButtonElement,
  group: PlaceGroup,
  { litPlaceId, name, stops }: PinDress,
): void {
  const { diameter, isProbable, names, personIds, placeIds, side, x, y } = group;
  const [fullName = ''] = names;
  const numbers = placeIds
    .flatMap((placeId) => stops.get(placeId) ?? [])
    .toSorted((one, other) => one - other);
  pin.classList.toggle('probable', isProbable);
  pin.classList.toggle('chosen', litPlaceId != null && placeIds.includes(litPlaceId));
  pin.setAttribute('aria-label', `${fullName}, ${mapCopy.people(personIds.size)}`);
  pin.style.setProperty('--pin-color', `var(${sideColor(side)})`);
  pin.style.setProperty('--pin-diameter', `${diameter}px`);
  pin.style.setProperty('transform', `translate(${x}px, ${y}px)`);
  const count = pin.querySelector<HTMLElement>('.map-pin-count');
  const label = pin.querySelector<HTMLElement>('.map-pin-name');
  count?.replaceChildren(numbers.length === 0 ? String(personIds.size) : stopNumbers(numbers));
  if (label != null) {
    dressName(label, group, name);
  }
}

function dressName(label: HTMLElement, { x, y }: PlaceGroup, name: PlacedName | null): void {
  const { bounds = { left: x, top: y }, text = '' } = name ?? {};
  label.replaceChildren(text);
  label.toggleAttribute('hidden', name == null);
  label.style.setProperty('left', `${bounds.left - x}px`);
  label.style.setProperty('top', `${bounds.top - y}px`);
}

function namePlace(
  { context, width }: CanvasFrame,
  { diameter, names, placeIds, x, y }: PlaceGroup,
  { bottom, litPlaceId, taken, top }: NameSpace,
): PlacedName | null {
  const isChosen = litPlaceId != null && placeIds.includes(litPlaceId);
  const reach = diameter / 2 + (isChosen ? 11 : 6);
  for (const text of names) {
    const nameWidth = context.measureText(text).width + EDGE_IN_PIXELS;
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

function areCrossing(one: Bounds, other: Bounds): boolean {
  return (
    one.left < other.right + 1 &&
    one.right > other.left - 1 &&
    one.top < other.bottom &&
    one.bottom > other.top
  );
}

function newPin(key: string): HTMLButtonElement {
  const pin = document.createElement('button');
  pin.classList.add('map-pin');
  pin.setAttribute('type', 'button');
  pin.dataset.group = key;
  pin.innerHTML =
    '<span class="map-pin-count" data-part="map-pin-count"></span><span class="map-pin-name" data-part="map-pin-name"></span>';
  pins.set(key, pin);
  return pin;
}

function stopNumbers(numbers: ReadonlyArray<number>): string {
  const [first = 0] = numbers;
  return numbers.length > 3 ? `${first}…` : numbers.join('·');
}

type Bounds = { bottom: number; left: number; right: number; top: number };

type NameSpace = {
  bottom: number;
  litPlaceId: string | null;
  taken: ReadonlyArray<Bounds>;
  top: number;
};

type PinDress = {
  litPlaceId: string | null;
  name: PlacedName | null;
  stops: ReadonlyMap<string, ReadonlyArray<number>>;
};

export type PinLook = {
  bottom: number;
  litPlaceId: string | null;
  stops: ReadonlyMap<string, ReadonlyArray<number>>;
  top: number;
};

type PlacedName = { bounds: Bounds; text: string };
