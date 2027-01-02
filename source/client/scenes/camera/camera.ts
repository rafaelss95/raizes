import type { Box } from '#source/client/family/family-types';

const ARC_STEEPNESS = 4;
const FLIGHT_ROOM = 1.25;
const HALF = 0.5;

export function fitToScreen(
  [startX, startY, endX, endY]: Box,
  { height, width }: ScreenSize,
  gap = 1.08,
): Camera {
  return {
    width: Math.max(endX - startX, ((endY - startY) * width) / height) * gap,
    x: (startX + endX) * HALF,
    y: (startY + endY) * HALF,
  };
}

export function interpolateCamera(from: Camera, to: Camera, progress: number): Camera {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const pullBack = Math.max(0, distance * FLIGHT_ROOM - Math.max(from.width, to.width));
  const width = Math.exp(
    Math.log(from.width) + (Math.log(to.width) - Math.log(from.width)) * progress,
  );
  return {
    width: width + pullBack * ARC_STEEPNESS * progress * (1 - progress),
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
  };
}

export type Camera = { width: number; x: number; y: number };

export type CameraFlight = { from: Camera; progress: number; to: Camera };

export type PlacedCamera = { middle: number; width: number; x: number; y: number };

export type ScreenSize = { height: number; width: number };
