import type { JourneyPainting, JourneyStop } from '#source/client/scenes/journey/journey-types';
import type { MapCurve } from '#source/client/scenes/journey/map-geometry';
import type { Glow } from '#source/client/scenes/opening/glow';
import { smoothStep } from '#source/client/motion/easing';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { roundLineEnds } from '#source/client/scenes/camera/canvas-frame';
import { originPlaceId } from '#source/client/scenes/journey/journey-people';
import {
  curveBetween,
  isSamePlaceOrState,
  placePoint,
  pointOnCurve,
} from '#source/client/scenes/journey/map-geometry';
import { drawGlow } from '#source/client/scenes/opening/glow';
import { SceneSide, sideColors } from '#source/client/scenes/opening/night-colors';

const STEP_COUNT = 40;

export function drawPaths(painting: JourneyPainting): void {
  const { context } = painting.frame;
  const glows = painting.scene.stops.flatMap((stop) => stopPaths(painting, stop));
  context.globalCompositeOperation = 'lighter';
  for (const glow of glows) {
    drawGlow(painting.frame, glow);
  }
  context.globalCompositeOperation = 'source-over';
}

export function strokeTwice(
  { frame }: JourneyPainting,
  { color, opacity, softOpacity, softWidth, width }: DoubleStroke,
): void {
  const { context } = frame;
  roundLineEnds(frame);
  context.strokeStyle = color;
  context.globalAlpha = softOpacity;
  context.lineWidth = softWidth;
  context.stroke();
  context.globalAlpha = opacity;
  context.lineWidth = width;
  context.stroke();
  context.globalAlpha = 1;
}

function drawCurve(painting: JourneyPainting, curve: MapCurve, path: PathLook): void {
  const { ending, frame, placed } = painting;
  const { context } = frame;
  const start = placed(curve.start);
  context.beginPath();
  context.moveTo(start.x, start.y);
  for (let index = 1; index <= path.progress * STEP_COUNT; index += 1) {
    const { x, y } = placed(pointOnCurve(curve, index / STEP_COUNT));
    context.lineTo(x, y);
  }
  const head = placed(pointOnCurve(curve, path.progress));
  context.lineTo(head.x, head.y);
  strokeTwice(painting, {
    color: path.color,
    opacity: path.isCurrent || ending > 0 ? 0.95 : 0.6,
    softOpacity: 0.22,
    softWidth: path.isCurrent ? 8 : 6,
    width: 2.2,
  });
}

function pulseGlows(
  { ending, placed, time, zoom }: JourneyPainting,
  curve: MapCurve,
  personId: string,
): ReadonlyArray<Glow> {
  if (ending <= 0 || curve.distance * zoom <= 60) {
    return [];
  }
  const cycle = (time * 0.2 + seededNoise(personId, 4)) % 1;
  return [...Array.from({ length: 4 }).keys()].flatMap((index) => {
    const share = cycle - index * 0.009;
    const size = (17 - index * 3) * ending;
    return share > 0 ? [{ ...placed(pointOnCurve(curve, share)), size }] : [];
  });
}

function stopPaths(painting: JourneyPainting, stop: JourneyStop): ReadonlyArray<Glow> {
  const { arrivalTime, departureTime, destinationId, placeId, sourceIds } = stop;
  const progress = smoothStep((painting.time - departureTime) / (arrivalTime - departureTime));
  if (destinationId == null || placeId == null || progress <= 0) {
    return [];
  }
  const travelers = new Map(sourceIds.map((id) => [originPlaceId(id), id]));
  return [...travelers].flatMap(([sourcePlaceId, personId]) => {
    if (isSamePlaceOrState(sourcePlaceId, placeId)) {
      return [];
    }
    const curve = curveBetween(placePoint(sourcePlaceId), placePoint(placeId));
    const side = painting.scene.sides.get(personId) ?? SceneSide.ROOT;
    drawCurve(painting, curve, {
      color: sideColors[side],
      isCurrent: painting.stop === stop,
      progress,
    });
    return progress < 1
      ? [{ ...painting.placed(pointOnCurve(curve, progress)), size: 90 }]
      : pulseGlows(painting, curve, personId);
  });
}

export type DoubleStroke = {
  color: string;
  opacity: number;
  softOpacity: number;
  softWidth: number;
  width: number;
};

type PathLook = { color: string; isCurrent: boolean; progress: number };
