import type { RefObject } from 'react';
import { useEffect, useEffectEvent, useRef } from 'react';
import type { Point } from '#source/client/motion/curves';
import type { ScreenSize } from '#source/client/scenes/camera/camera';
import type { MapPin } from '#source/client/scenes/map/map-pins';
import { addCameraGestures } from '#source/client/scenes/camera/camera-gestures';
import { mapLimits } from '#source/client/scenes/map/map-camera';
import { pinAt } from '#source/client/scenes/map/map-pins';
import { chooseGroup } from '#source/client/scenes/map/map-sheets';
import { changeCamera, mapStage, zoomBy } from '#source/client/scenes/map/map-stage';

const DOUBLE_TAP_IN_MILLISECONDS = 320;
const DOUBLE_TAP_REACH_IN_PIXELS = 30;
const DOUBLE_TAP_ZOOM = 2.2;
const HALF = 0.5;

export function useMapGestures(
  surface: RefObject<HTMLElement | null>,
  pins: ReadonlyArray<MapPin>,
): void {
  const lastTap = useRef<MapTap | null>(null);
  const handleTap = useEffectEvent((point: Point): void => {
    const group = pinAt(pins, point);
    if (group != null) {
      chooseGroup(group);
      return;
    }
    const now = performance.now();
    const isDouble = isNearTap(lastTap.current, { point, time: now });
    lastTap.current = isDouble ? null : { point, time: now };
    if (isDouble) {
      zoomBy(DOUBLE_TAP_ZOOM, point);
    }
  });
  useEffect(() => {
    if (surface.current != null) {
      addCameraGestures(surface.current, {
        camera: () => {
          const { camera, size } = mapStage.current();
          return camera == null ? null : { ...camera, middle: middleOf(size) };
        },
        change: changeCamera,
        limits: () => mapLimits(mapStage.current().size),
        tap: (point) => handleTap(point),
      });
    }
  }, [surface]);
}

function middleOf({ height }: ScreenSize): number {
  return height * HALF;
}

function isNearTap(before: MapTap | null, { point, time }: MapTap): boolean {
  return (
    before != null &&
    time - before.time < DOUBLE_TAP_IN_MILLISECONDS &&
    Math.hypot(before.point.x - point.x, before.point.y - point.y) < DOUBLE_TAP_REACH_IN_PIXELS
  );
}

type MapTap = { point: Point; time: number };
