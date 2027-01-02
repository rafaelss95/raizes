import type { Point } from '#source/client/motion/curves';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import type { Inset, ShownPlaces } from '#source/client/scenes/map/map-types';
import { clamp } from '#source/client/motion/easing';
import { boundedCamera } from '#source/client/scenes/camera/camera-gestures';
import { placeOf, placePoint } from '#source/client/scenes/journey/map-geometry';
import { greatest, least } from '#source/domain/extremes';

const AREA_ZOOM = 40;
const CLOSEST_ZOOM = 2600;
const FARTHEST_ZOOM = 1.6;
const SMALLEST_SIDE_IN_PIXELS = 60;

export function cameraOn(
  placeIds: ReadonlyArray<string>,
  { inset, maximumZoom, screen }: Framing,
): Camera {
  const points = placeIds.map((placeId) => placePoint(placeId));
  const [startX, endX] = rangeOf(points.map(({ x }) => x));
  const [startY, endY] = rangeOf(points.map(({ y }) => y));
  const width = Math.max(SMALLEST_SIDE_IN_PIXELS, screen.width - inset.left - inset.right);
  const height = Math.max(SMALLEST_SIDE_IN_PIXELS, screen.height - inset.top - inset.bottom);
  const zoom = Math.min(maximumZoom, width / (endX - startX), height / (endY - startY));
  const camera = {
    width: screen.width / zoom,
    x: (startX + endX) / 2 + (inset.right - inset.left) / 2 / zoom,
    y: (startY + endY) / 2 + (inset.bottom - inset.top) / 2 / zoom,
  };
  return boundedCamera(camera, mapLimits(screen));
}

export function mapLimits({ width }: ScreenSize): CameraLimits {
  return {
    box: [-80, -65, 20, 45],
    maximumWidth: width / FARTHEST_ZOOM,
    minimumWidth: width / CLOSEST_ZOOM,
  };
}

export function placedOn(camera: Camera, { height, width }: ScreenSize): (point: Point) => Point {
  const zoom = width / camera.width;
  return ({ x, y }) => ({
    x: (x - camera.x) * zoom + width / 2,
    y: (y - camera.y) * zoom + height / 2,
  });
}

export function placeZoom(placeId: string, places: ShownPlaces): number {
  if (placeOf(placeId).area != null) {
    return AREA_ZOOM;
  }
  const { x, y } = placePoint(placeId);
  const distances = [...places.keys()].flatMap((otherId) => {
    const other = placePoint(otherId);
    const isCity = otherId !== placeId && placeOf(otherId).area == null;
    return isCity ? [Math.hypot(other.x - x, other.y - y)] : [];
  });
  return clamp(54 / least(distances), 230, 900);
}

function rangeOf(values: ReadonlyArray<number>): readonly [number, number] {
  return [least(values), greatest(values)];
}

type Framing = { inset: Inset; maximumZoom: number; screen: ScreenSize };
