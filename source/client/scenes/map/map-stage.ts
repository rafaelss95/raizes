import type { Point } from '#source/client/motion/curves';
import type { Camera, CameraFlight, ScreenSize } from '#source/client/scenes/camera/camera';
import type {
  Inset,
  PlaceGroup,
  ShownPlaces,
  TravelLeg,
} from '#source/client/scenes/map/map-types';
import { viewState } from '#source/client/app/view-state';
import { clamp } from '#source/client/motion/easing';
import { elementOf, isMotionReduced, isPhone } from '#source/client/page/dom';
import { advancedFlight } from '#source/client/scenes/camera/camera-flight';
import { boundedCamera, enlargedCamera } from '#source/client/scenes/camera/camera-gestures';
import { canvasSize, prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { placePoint } from '#source/client/scenes/journey/map-geometry';
import { cameraOn, mapLimits, placedOn, placeZoom } from '#source/client/scenes/map/map-camera';
import { chosenPersonId, chosenPlaceId } from '#source/client/scenes/map/map-choice';
import { drawLand, drawNames, drawScale } from '#source/client/scenes/map/map-drawing';
import { groupPlaces } from '#source/client/scenes/map/map-groups';
import { personPlaces, travelLegs, travelStops } from '#source/client/scenes/map/map-people';
import { pinWithNameAt, placePins } from '#source/client/scenes/map/map-pins';
import { drawRoutes, mapRoutes } from '#source/client/scenes/map/map-routes';

const CLOSE_INSET_IN_PIXELS = 44;
const EMPTY_MAP_ZOOM = 6;
const FLIGHT_IN_MILLISECONDS = 750;
const ROUTE_DELAY_IN_MILLISECONDS = 700;
const ROUTE_IN_MILLISECONDS = 1100;
const SHARPNESS = 3;
const SHEET_WIDTH_IN_PIXELS = 430;
const TAP_REACH_IN_PIXELS = 22;
const WIDE_INSET_IN_PIXELS = 70;
const WIDE_ZOOM = 120;
const stage: Stage = {
  camera: null,
  flight: null,
  frameRequest: null,
  groups: [],
  lastFrameAt: 0,
  legs: [],
  places: new Map(),
  routeStartedAt: null,
  size: { height: 0, width: 0 },
};

export function changeCamera(camera: Camera): void {
  stage.flight = null;
  stage.camera = camera;
  requestPaint();
}

export function currentCamera(): Camera | null {
  return stage.camera;
}

export function currentLimits(): ReturnType<typeof mapLimits> {
  return mapLimits(stage.size);
}

export function currentZoom(): number {
  return stage.camera == null ? 0 : stage.size.width / stage.camera.width;
}

export function flyTo(
  placeIds: ReadonlyArray<string>,
  maximumZoom = WIDE_ZOOM,
  minimumZoom = 0,
): void {
  const { size } = stage;
  if (placeIds.length > 0 && size.width > 0) {
    const camera = cameraOn(placeIds, { inset: freeInset(), maximumZoom, screen: size });
    const width = minimumZoom > 0 ? size.width / minimumZoom : camera.width;
    fly(boundedCamera({ ...camera, width: Math.min(camera.width, width) }, mapLimits(size)));
  }
}

export function forgetCamera(): void {
  if (stage.frameRequest != null) {
    cancelAnimationFrame(stage.frameRequest);
  }
  Object.assign(stage, { camera: null, flight: null, frameRequest: null, routeStartedAt: null });
}

export function groupAt({ x, y }: Point): PlaceGroup | null {
  const named = groupWithKey(pinWithNameAt({ x, y }) ?? undefined);
  if (named != null) {
    return named;
  }
  const distanceTo = (group: PlaceGroup): number => Math.hypot(group.x - x, group.y - y);
  const [nearest = null] = stage.groups.toSorted(
    (one, other) => distanceTo(one) - distanceTo(other),
  );
  return nearest != null &&
    distanceTo(nearest) <= Math.max(TAP_REACH_IN_PIXELS, nearest.diameter / 2 + 4)
    ? nearest
    : null;
}

export function groupWithKey(key: string | undefined): PlaceGroup | null {
  return stage.groups.find((group) => group.key === key) ?? null;
}

export function measureStage(): void {
  const size = canvasSize(canvasElement());
  const { camera, size: before } = stage;
  stage.size = size;
  if (size.width === 0) {
    return;
  }
  if (camera == null || before.width === 0) {
    stage.flight = null;
    stage.camera = firstCamera();
  } else {
    stage.camera = { ...camera, width: (camera.width * size.width) / before.width };
  }
  requestPaint();
}

export function requestPaint(): void {
  stage.frameRequest ??= requestAnimationFrame(paintFrame);
}

export function setStagePlaces(places: ShownPlaces, legs: ReadonlyArray<TravelLeg>): void {
  Object.assign(stage, { legs, places });
  if (stage.camera != null && stage.size.width > 0 && !isAnyPlaceVisible()) {
    flyTo([...places.keys()]);
  }
  requestPaint();
}

export function startRoute(): void {
  stage.routeStartedAt = isMotionReduced() ? null : performance.now() + ROUTE_DELAY_IN_MILLISECONDS;
  requestPaint();
}

export function zoomBy(factor: number, point = freeCenter()): void {
  const { camera, size } = stage;
  if (camera == null) {
    return;
  }
  const limits = mapLimits(size);
  const placed = { ...camera, middle: size.height / 2 };
  const enlargement = { factor: 1 / factor, limits, point, screenWidth: size.width };
  fly(boundedCamera(enlargedCamera(placed, enlargement), limits));
}

function canvasElement(): HTMLCanvasElement {
  return elementOf('map-canvas', HTMLCanvasElement);
}

function fly(to: Camera): void {
  if (stage.camera == null || isMotionReduced()) {
    changeCamera(to);
    return;
  }
  stage.flight = { from: stage.camera, progress: 0, to };
  stage.lastFrameAt = performance.now();
  requestPaint();
}

function firstCamera(): Camera {
  const { places, size } = stage;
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

function freeCenter(): Point {
  const { height, width } = stage.size;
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

function isAnyPlaceVisible(): boolean {
  const { camera, places, size } = stage;
  if (camera == null) {
    return false;
  }
  const placed = placedOn(camera, size);
  return [...places.keys()].some((placeId) => {
    const { x, y } = placed(placePoint(placeId));
    return x > 10 && x < size.width - 10 && y > 50 && y < size.height - freeInset().bottom + 20;
  });
}

function moveCamera(now: number): void {
  if (stage.flight == null) {
    return;
  }
  const { camera, flight } = advancedFlight(
    stage.flight,
    now - stage.lastFrameAt,
    FLIGHT_IN_MILLISECONDS,
  );
  Object.assign(stage, { camera, flight, lastFrameAt: now });
}

function paint(camera: Camera, now: number): void {
  const { legs, places, size } = stage;
  const frame = prepareCanvas(canvasElement(), SHARPNESS);
  const placed = placedOn(camera, size);
  const painting = { camera, frame, placed, zoom: size.width / camera.width };
  const personId = chosenPersonId();
  const litPlaceId = chosenPlaceId();
  const stops = personId == null ? new Map<string, ReadonlyArray<number>>() : stopsOf(personId);
  const groups =
    personId == null
      ? groupPlaces(places, placed)
      : groupPlaces(personPlaces(personId), placed).map((group) => withStops(group, stops));
  stage.groups = groups;
  drawLand(painting, places);
  drawNames(painting, groups);
  drawRoutes(frame, mapRoutes(personId == null ? legs : travelLegs(personId), groups), {
    litPlaceId,
    progress: personId == null ? null : routeProgress(now),
  });
  placePins(frame, groups, { ...nameRoom(), litPlaceId, stops });
  drawScale(painting, scalePlace());
}

function paintFrame(now: number): void {
  stage.frameRequest = null;
  moveCamera(now);
  if (stage.camera == null || stage.size.width === 0) {
    return;
  }
  paint(stage.camera, now);
  if (stage.routeStartedAt != null && routeProgress(now) === 1) {
    stage.routeStartedAt = null;
  }
  if (stage.flight != null || stage.routeStartedAt != null) {
    requestPaint();
  }
}

function nameRoom(): NameRoom {
  const { height } = stage.size;
  if (!isPhone()) {
    return { bottom: height, top: 4 };
  }
  return viewState.mapSheet == null
    ? { bottom: height, top: 48 }
    : { bottom: height - sheetHeight(), top: 4 };
}

function routeProgress(now: number): number {
  return stage.routeStartedAt == null
    ? 1
    : clamp((now - stage.routeStartedAt) / ROUTE_IN_MILLISECONDS);
}

function scalePlace(): Point {
  const { height } = stage.size;
  return isPhone() ? { x: 12, y: height - 58 } : { x: 260, y: height - 18 };
}

function sheetHeight(): number {
  return elementOf('map-sheet', HTMLElement).offsetHeight;
}

function stopsOf(personId: string): ReadonlyMap<string, ReadonlyArray<number>> {
  const stops = new Map<string, number[]>();
  for (const [index, { placeId }] of travelStops(personId).entries()) {
    stops.set(placeId, [stops.get(placeId) ?? [], index + 1].flat());
  }
  return stops;
}

function withStops(
  group: PlaceGroup,
  stops: ReadonlyMap<string, ReadonlyArray<number>>,
): PlaceGroup {
  const count = group.placeIds.flatMap((placeId) => stops.get(placeId) ?? []).length;
  return { ...group, diameter: count > 1 ? 16 + Math.min(4, count) * 11 : 28 };
}

type NameRoom = { bottom: number; top: number };

type Stage = {
  camera: Camera | null;
  flight: CameraFlight | null;
  frameRequest: number | null;
  groups: ReadonlyArray<PlaceGroup>;
  lastFrameAt: number;
  legs: ReadonlyArray<TravelLeg>;
  places: ShownPlaces;
  routeStartedAt: number | null;
  size: ScreenSize;
};
