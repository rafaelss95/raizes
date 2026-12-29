import type { Camera, CameraFlight } from '#source/client/scenes/camera/camera';
import { smoothStep } from '#source/client/motion/easing';
import { interpolateCamera } from '#source/client/scenes/camera/camera';

const LONGEST_FRAME_IN_MILLISECONDS = 50;

export function advancedFlight(
  flight: CameraFlight,
  elapsed: number,
  duration: number,
): FlightStep {
  const progress = flight.progress + Math.min(LONGEST_FRAME_IN_MILLISECONDS, elapsed) / duration;
  return {
    camera: interpolateCamera(flight.from, flight.to, smoothStep(progress)),
    flight: progress >= 1 ? null : { ...flight, progress },
  };
}

export type FlightStep = { camera: Camera; flight: CameraFlight | null };
