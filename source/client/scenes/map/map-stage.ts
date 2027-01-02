import type { Point } from '#source/client/motion/curves';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type { Inset, ShownPlaces } from '#source/client/scenes/map/map-types';
import { Store } from '#source/client/app/store';
import { viewState } from '#source/client/app/view-state';
import { playProgress } from '#source/client/design-system/play-progress';
import { smoothStep } from '#source/client/motion/easing';
import { isMotionReduced, isPhone } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { interpolateCamera } from '#source/client/scenes/camera/camera';
import { boundedCamera, enlargedCamera } from '#source/client/scenes/camera/camera-gestures';
import { placePoint } from '#source/client/scenes/journey/map-geometry';
import { cameraOn, mapLimits, placedOn, placeZoom } from '#source/client/scenes/map/map-camera';
import { chosenPersonId, chosenPlaceId } from '#source/client/scenes/map/map-choice';
import { personPlaces } from '#source/client/scenes/map/map-people';

const CLOSE_INSET_IN_PIXELS = 44;
const EMPTY_MAP_ZOOM = 6;
const SHEET_HEIGHT_IN_PIXELS = 360;
const SHEET_SHARE = 0.54;
const SHEET_WIDTH_IN_PIXELS = 430;
const WIDE_INSET_IN_PIXELS = 70;
const WIDE_ZOOM = 120;
const startStage: MapStage = { camera: null, routeProgress: 1, size: { height: 0, width: 0 } };
const moves: MapMoves = { flight: null, route: null };
export const mapStage = new Store<MapStage>(startStage);

export function changeCamera(camera: Camera): void {
  moves.flight?.();
  moves.flight = null;
  changeStage({ camera });
}

export function currentZoom(): number {
  const { camera, size } = mapStage.current();
  return camera == null ? 0 : size.width / camera.width;
}

export function flyTo(
  placeIds: ReadonlyArray<string>,
  maximumZoom = WIDE_ZOOM,
  minimumZoom = 0,
): void {
  const { size } = mapStage.current();
  if (placeIds.length > 0 && size.width > 0) {
    const camera = cameraOn(placeIds, { inset: freeInset(), maximumZoom, screen: size });
    const width = minimumZoom > 0 ? size.width / minimumZoom : camera.width;
    fly(boundedCamera({ ...camera, width: Math.min(camera.width, width) }, mapLimits(size)));
  }
}

export function forgetStage(): void {
  moves.flight?.();
  moves.route?.();
  Object.assign(moves, { flight: null, route: null });
  mapStage.change(startStage);
}

export function keepPlacesVisible(places: ShownPlaces): void {
  const { camera, size } = mapStage.current();
  if (camera != null && size.width > 0 && !isAnyPlaceVisible(places, camera)) {
    flyTo([...places.keys()]);
  }
}

export function measureStage(size: ScreenSize, places: ShownPlaces): void {
  const { camera, size: before } = mapStage.current();
  if (size.width === 0) {
    changeStage({ size });
  } else if (camera == null || before.width === 0) {
    changeStage({ size });
    changeCamera(firstCamera(places));
  } else {
    changeStage({ camera: { ...camera, width: (camera.width * size.width) / before.width }, size });
  }
}

export function nameRoom(): NameRoom {
  const { height } = mapStage.current().size;
  if (!isPhone()) {
    return { bottom: height, top: 4 };
  }
  return viewState.mapSheet == null
    ? { bottom: height, top: 48 }
    : { bottom: height - sheetHeight(), top: 4 };
}

export function startRoute(): void {
  moves.route?.();
  if (isMotionReduced()) {
    changeStage({ routeProgress: 1 });
    return;
  }
  changeStage({ routeProgress: 0 });
  moves.route = playProgress({
    delay: 0.7,
    duration: 1.1,
    onProgress: (routeProgress) => changeStage({ routeProgress }),
  });
}

export function zoomBy(factor: number, point = freeCenter()): void {
  const { camera, size } = mapStage.current();
  if (camera == null) {
    return;
  }
  const limits = mapLimits(size);
  const placed = { ...camera, middle: size.height / 2 };
  const enlargement = { factor: 1 / factor, limits, point, screenWidth: size.width };
  fly(boundedCamera(enlargedCamera(placed, enlargement), limits));
}

function changeStage(change: Partial<MapStage>): void {
  mapStage.change({ ...mapStage.current(), ...change });
}

function firstCamera(places: ShownPlaces): Camera {
  const { size } = mapStage.current();
  const personId = chosenPersonId();
  const placeId = chosenPlaceId();
  const own = personId == null ? [] : [...personPlaces(personId).keys()];
  const chosen = placeId == null ? own : [placeId];
  const placeIds = chosen.length === 0 ? [...places.keys()] : chosen;
  const maximumZoom = placeId == null ? WIDE_ZOOM : placeZoom(placeId, places);
  return placeIds.length === 0
    ? { width: size.width / EMPTY_MAP_ZOOM, x: -27, y: -8 }
    : cameraOn(placeIds, { inset: freeInset(), maximumZoom, screen: size });
}

function fly(to: Camera): void {
  const { camera: from } = mapStage.current();
  if (from == null || isMotionReduced()) {
    changeCamera(to);
    return;
  }
  moves.flight?.();
  moves.flight = playProgress({
    duration: 0.75,
    onProgress: (progress) =>
      changeStage({ camera: interpolateCamera(from, to, smoothStep(progress)) }),
  });
}

function freeCenter(): Point {
  const { height, width } = mapStage.current().size;
  const inset = freeInset();
  return { x: (width + inset.left - inset.right) / 2, y: (height + inset.top - inset.bottom) / 2 };
}

function freeInset(): Inset {
  const isOpen = viewState.mapSheet != null;
  if (isPhone()) {
    return {
      bottom: isOpen ? sheetHeight() + 30 : 78,
      left: CLOSE_INSET_IN_PIXELS,
      right: CLOSE_INSET_IN_PIXELS,
      top: isOpen ? 34 : 76,
    };
  }
  return {
    bottom: 60,
    left: WIDE_INSET_IN_PIXELS,
    right: isOpen ? SHEET_WIDTH_IN_PIXELS : WIDE_INSET_IN_PIXELS,
    top: 60,
  };
}

function isAnyPlaceVisible(places: ShownPlaces, camera: Camera): boolean {
  const { size } = mapStage.current();
  const placed = placedOn(camera, size);
  return [...places.keys()].some((placeId) => {
    const { x, y } = placed(placePoint(placeId));
    return x > 10 && x < size.width - 10 && y > 50 && y < size.height - freeInset().bottom + 20;
  });
}

function sheetHeight(): number {
  const { height } = mapStage.current().size;
  return Math.round(Math.min(height * SHEET_SHARE, SHEET_HEIGHT_IN_PIXELS * textScale()));
}

type MapMoves = { flight: (() => void) | null; route: (() => void) | null };

export type MapStage = { camera: Camera | null; routeProgress: number; size: ScreenSize };

export type NameRoom = { bottom: number; top: number };
