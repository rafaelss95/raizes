import type { Point } from '#source/client/motion/curves';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type { PlaceGroup } from '#source/client/scenes/map/map-types';
import { WordLook } from '#source/client/design-system/map-drawing';
import { family } from '#source/client/family/family-store';
import { clamp } from '#source/client/motion/easing';
import { isPhone } from '#source/client/page/dom';
import {
  kilometersBetween,
  latitudeAt,
  placeOf,
  projected,
} from '#source/client/scenes/journey/map-geometry';
import { mapCopy, stateNames } from '#source/client/texts/map-texts';

const FARTHEST_SCALE_ZOOM = 14;
const NAMED_STATE_ZOOM = 18;
const SCALE_BAR_IN_PIXELS = 70;
const oceanPosition = [10, -37] as const;
const scaleSteps = [5, 2, 1];
const statePositions = [
  ['BA', [-11.4, -43.4]],
  ['ES', [-19.6, -40.6]],
  ['GO', [-15.9, -50]],
  ['MG', [-18.7, -44.6]],
  ['PE', [-8.35, -37.7]],
  ['PR', [-24.6, -51.4]],
  ['RJ', [-22.1, -42.6]],
  ['SE', [-10.45, -37.5]],
  ['SP', [-21.7, -49.2]],
  ['TO', [-9.2, -48.4]],
] as const;

export function mapScale(camera: Camera, { height, width }: ScreenSize): MapScale | null {
  const zoom = width / camera.width;
  if (zoom < FARTHEST_SCALE_ZOOM) {
    return null;
  }
  const latitude = latitudeAt(camera.y);
  const kilometersPerPixel = kilometersBetween([latitude, 0], [latitude, 1]) / zoom;
  const longest = kilometersPerPixel * SCALE_BAR_IN_PIXELS;
  const power = 10 ** Math.floor(Math.log10(longest));
  const kilometers = (scaleSteps.find((step) => step * power <= longest) ?? 1) * power;
  const place = isPhone() ? { x: 12, y: height - 58 } : { x: 260, y: height - 18 };
  return { ...place, text: mapCopy.kilometers(kilometers), width: kilometers / kilometersPerPixel };
}

export function mapWords(view: WordView): ReadonlyArray<MapWord> {
  const { groups, zoom } = view;
  const hasStates = zoom > NAMED_STATE_ZOOM && zoom < 230;
  const states = hasStates
    ? statePositions.map(([state, position]) =>
        wordAt(view, position, { look: WordLook.STATE, text: stateNames.get(state) ?? state }),
      )
    : [];
  const shown = new Set(groups.flatMap(({ placeIds }) => placeIds.map((id) => placeOf(id).name)));
  const references = family().mapReferences.flatMap(({ name, position, scale }) =>
    zoom >= scale && !shown.has(name)
      ? [wordAt(view, position, { look: WordLook.PLACE, text: name })]
      : [],
  );
  return [
    oceanWords(view),
    [states, references].flat().filter((word) => isFree(view, word)),
  ].flat();
}

function isFree({ groups, size: { height, width } }: WordView, { x, y }: Point): boolean {
  const isInside = x > 0 && x < width && y > 0 && y < height;
  return (
    isInside &&
    !groups.some(
      (group) =>
        Math.abs(group.x - x) < 46 + group.diameter / 2 &&
        Math.abs(group.y - y) < 22 + group.diameter / 2,
    )
  );
}

function oceanWords({ placed, zoom }: WordView): ReadonlyArray<MapWord> {
  if (zoom > FARTHEST_SCALE_ZOOM) {
    return [];
  }
  const { x, y } = placed(projected(oceanPosition));
  const size = clamp(zoom * 2, 14, 20);
  return mapCopy.ocean.map((text, index) => ({
    look: WordLook.SEA,
    size,
    text,
    x,
    y: y - 11 + index * 22,
  }));
}

function wordAt(
  { placed }: WordView,
  position: readonly [number, number],
  { look, text }: WordText,
): MapWord {
  return { ...placed(projected(position)), look, size: 12, text };
}

export type MapScale = Point & ScaleBar;

export type MapWord = Point & SizedWord;

type ScaleBar = { text: string; width: number };

type SizedWord = { look: WordLook; size: number; text: string };

type WordText = { look: WordLook; text: string };

export type WordView = {
  groups: ReadonlyArray<PlaceGroup>;
  placed: (point: Point) => Point;
  size: ScreenSize;
  zoom: number;
};
