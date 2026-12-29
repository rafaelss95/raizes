import type { Box } from '#source/client/family/family-types';

export function fitToScreen(
  [startX, startY, endX, endY]: Box,
  { height, width }: ScreenSize,
  gap = 1.08,
): Camera {
  return {
    width: Math.max(endX - startX, ((endY - startY) * width) / height) * gap,
    x: (startX + endX) / 2,
    y: (startY + endY) / 2,
  };
}

export function interpolateCamera(from: Camera, to: Camera, progress: number): Camera {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const pullBack = Math.max(0, distance * 1.25 - Math.max(from.width, to.width));
  const width = Math.exp(
    Math.log(from.width) + (Math.log(to.width) - Math.log(from.width)) * progress,
  );
  return {
    width: width + pullBack * 4 * progress * (1 - progress),
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
  };
}

export type Camera = { width: number; x: number; y: number };

export type CameraFlight = { from: Camera; progress: number; to: Camera };

export type PlacedCamera = { middle: number; width: number; x: number; y: number };

export type ScreenSize = { height: number; width: number };
