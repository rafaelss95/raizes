import type { Point } from '#source/client/motion/curves';
import type { JourneyPainting, JourneyStop } from '#source/client/scenes/journey/journey-types';
import { personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { clamp, easeOut, easeOutBack, smoothStep } from '#source/client/motion/easing';
import { fillCircle, traceCircle } from '#source/client/scenes/camera/canvas-frame';
import { boldSerifFont, outlinedText } from '#source/client/scenes/camera/canvas-text';
import { peopleByPlace } from '#source/client/scenes/journey/journey-people';
import {
  curveBetween,
  isSamePlaceOrState,
  placePoint,
  pointOnCurve,
} from '#source/client/scenes/journey/map-geometry';
import { nightColors, SceneSide, sideColors } from '#source/client/scenes/opening/night-colors';
import { shortName } from '#source/client/scenes/opening/opening-placement';

export function drawTravelers(painting: JourneyPainting, stop: JourneyStop): void {
  const { arrivalTime, departureTime, destinationId, placeId } = stop;
  const fade = 1 - smoothStep((painting.time - stop.endTime + 0.45) / 0.45);
  const progress =
    destinationId == null
      ? 0
      : smoothStep((painting.time - departureTime) / (arrivalTime - departureTime));
  if (!stop.isAlreadyThere) {
    drawDepartures(painting, stop, { fade, progress });
  }
  if (destinationId != null && placeId != null && painting.time > arrivalTime - 0.1) {
    drawArrival(painting, { arrivalTime, destinationId, fade, placeId });
  }
}

function drawArrival(
  painting: JourneyPainting,
  { arrivalTime, destinationId, fade, placeId }: Arrival,
): void {
  const { frame, placed, time } = painting;
  const { context } = frame;
  const { x, y } = placed(placePoint(placeId));
  const size = easeOutBack((time - arrivalTime + 0.1) / 0.6);
  drawFace(painting, destinationId, {
    isNamed: true,
    opacity: fade,
    radius: 27 * size,
    x,
    y: y - 50,
  });
  const wave = (time - arrivalTime) / 1.2;
  if (wave > 0 && wave < 1) {
    context.globalAlpha = (1 - wave) * 0.7;
    context.strokeStyle = nightColors.light;
    context.lineWidth = 2;
    traceCircle(frame, { radius: 8 + easeOut(wave) * 80, x, y });
    context.stroke();
    context.globalAlpha = 1;
  }
}

function drawDepartures(
  painting: JourneyPainting,
  { placeId, sourceIds, startTime }: JourneyStop,
  { fade, progress }: Departure,
): void {
  const arriving = smoothStep((progress - 0.82) / 0.18);
  for (const [sourcePlaceId, people] of peopleByPlace(sourceIds)) {
    const { x, y } = painting.placed(travelPoint(sourcePlaceId, placeId, progress));
    for (const [index, id] of people.entries()) {
      const sinceStart = painting.time - startTime - 0.7 - index * 0.14;
      drawFace(painting, id, {
        isNamed: progress < 0.5,
        opacity: (1 - arriving) * fade * clamp(sinceStart / 0.2),
        radius: 21 * easeOutBack(sinceStart / 0.55) * (1 - arriving * 0.9),
        x: x + (index - (people.length - 1) / 2) * 62 * (1 - arriving),
        y: y - 42 * (1 - arriving),
      });
    }
  }
}

function drawFace(
  { frame, scene }: JourneyPainting,
  id: string,
  { isNamed, opacity, radius, x, y }: Face,
): void {
  if (opacity <= 0 || radius <= 0) {
    return;
  }
  const { context } = frame;
  const tone = sideColors[scene.sides.get(id) ?? SceneSide.ROOT];
  context.globalAlpha = opacity;
  fillCircle(frame, { radius, x, y }, nightColors.night);
  context.lineWidth = 1.8;
  context.strokeStyle = tone;
  context.stroke();
  context.fillStyle = tone;
  context.font = boldSerifFont(radius * 0.74);
  context.fillText(initials(personOf(id).name), x, y + radius * 0.05);
  if (isNamed) {
    outlinedText(frame, { font: boldSerifFont(14), text: shortName(id), x, y: y - radius - 11 });
  }
  context.globalAlpha = 1;
}

function travelPoint(fromPlaceId: string, toPlaceId: string | null, progress: number): Point {
  const start = placePoint(fromPlaceId);
  return toPlaceId == null || isSamePlaceOrState(fromPlaceId, toPlaceId)
    ? start
    : pointOnCurve(curveBetween(start, placePoint(toPlaceId)), progress);
}

type Arrival = { arrivalTime: number; destinationId: string; fade: number; placeId: string };

type Departure = { fade: number; progress: number };

type Face = { isNamed: boolean; opacity: number; radius: number; x: number; y: number };
