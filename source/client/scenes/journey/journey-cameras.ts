import type { Point } from '#source/client/motion/curves';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type {
  JourneyCameras,
  JourneyScene,
  JourneyStop,
  StopCameras,
} from '#source/client/scenes/journey/journey-types';
import { smoothStep } from '#source/client/motion/easing';
import { fitToScreen, interpolateCamera } from '#source/client/scenes/camera/camera';
import { originPlaceId, originPlaceIds } from '#source/client/scenes/journey/journey-people';
import {
  curveBetween,
  isSamePlaceOrState,
  kilometersBetween,
  placeOf,
  placePoint,
  pointOnCurve,
} from '#source/client/scenes/journey/map-geometry';
import { greatest, least } from '#source/domain/extremes';

const AREA_RADIUS_IN_DEGREES = 2.6;
const MAP_BOTTOM_IN_PIXELS = 236;
const MAP_TOP_IN_PIXELS = 70;
const NARROW_WIDTH_IN_PIXELS = 700;
const NEAR_KILOMETERS = 120;
const SETTLING_IN_SECONDS = 1.35;

export function framePlaces(
  placeIds: ReadonlyArray<string>,
  usable: ScreenSize,
  { gap = 1.5, narrowest }: Framing,
): Camera {
  const points = placeIds.flatMap((placeId) => {
    const { x, y } = placePoint(placeId);
    const radius = placeOf(placeId).area == null ? 0 : AREA_RADIUS_IN_DEGREES;
    return [
      { x: x - radius, y: y - radius },
      { x: x + radius, y: y + radius },
    ];
  });
  const camera = pointsCamera(points, usable, gap);
  return {
    ...camera,
    width: Math.max(camera.width, narrowest * Math.max(1, usable.width / NARROW_WIDTH_IN_PIXELS)),
  };
}

export function journeyCamera(scene: JourneyScene, cameras: JourneyCameras, time: number): Camera {
  const { final, stops, usable } = cameras;
  let previous: Camera = { ...final, width: final.width * 1.12 };
  for (const [index, stop] of scene.stops.entries()) {
    const { arrival, departure } = stops[index] ?? { arrival: final, departure: final };
    if (time < stop.departureTime) {
      const share = (time - stop.startTime + 0.5) / (stop.departureTime - stop.startTime + 0.1);
      return interpolateCamera(previous, departure, smoothStep(share));
    }
    if (stop.isAlreadyThere && time < stop.endTime) {
      const share = (time - stop.startTime) / SETTLING_IN_SECONDS;
      return interpolateCamera(previous, arrival, smoothStep(share));
    }
    if (time < stop.endTime) {
      return travelCamera(stop, { arrival, departure }, { time, usable });
    }
    previous = arrival;
  }
  return interpolateCamera(previous, final, smoothStep((time - scene.pullBackTime) / 1.9));
}

export function journeyCameras(
  scene: JourneyScene,
  screen: ScreenSize,
  textHeight: number,
): JourneyCameras {
  const { height, width } = screen;
  const bottom = Math.min(Math.max(MAP_BOTTOM_IN_PIXELS, textHeight - 24), height * 0.46);
  const usable = { height: height - bottom - MAP_TOP_IN_PIXELS, width };
  const placeIds = [...scene.onMap.keys()];
  return {
    final:
      placeIds.length === 0
        ? { width: 46 * Math.max(1, width / NARROW_WIDTH_IN_PIXELS), x: -52, y: 14 }
        : framePlaces(placeIds, usable, { gap: 1.28, narrowest: 4 }),
    middle: MAP_TOP_IN_PIXELS + usable.height / 2,
    screen,
    stops: scene.stops.map((stop) => stopCameras(stop, usable)),
    usable,
  };
}

function isNear(first: string, second: string): boolean {
  return (
    isSamePlaceOrState(first, second) ||
    kilometersBetween(placeOf(first).position, placeOf(second).position) < NEAR_KILOMETERS
  );
}

function pointsCamera(points: ReadonlyArray<Point>, usable: ScreenSize, gap: number): Camera {
  const positionsX = points.map(({ x }) => x);
  const positionsY = points.map(({ y }) => y);
  return fitToScreen(
    [least(positionsX), least(positionsY), greatest(positionsX), greatest(positionsY)],
    usable,
    gap,
  );
}

function stopCameras(stop: JourneyStop, usable: ScreenSize): StopCameras {
  const { destinationId, isAlreadyThere, meeting, placeId, sourceIds } = stop;
  const sources = originPlaceIds(sourceIds);
  if (placeId != null && meeting != null) {
    return {
      arrival: framePlaces([placeId], usable, { gap: 2.1, narrowest: 3.4 }),
      departure: framePlaces([placeId, ...sources], usable, { gap: 1.35, narrowest: 5 }),
    };
  }
  const departure = framePlaces(sources, usable, { narrowest: 5 });
  if (placeId == null || destinationId == null) {
    return { arrival: departure, departure };
  }
  const near = sourceIds.flatMap((id) => {
    const source = originPlaceId(id);
    return isNear(source, placeId) ? [source] : [];
  });
  const isOnlyNear = near.length === sourceIds.length;
  const arrival = framePlaces([placeId, ...near], usable, {
    gap: 2.1,
    narrowest: isOnlyNear ? 0.42 : 3.4,
  });
  return { arrival, departure: isOnlyNear || isAlreadyThere ? arrival : departure };
}

function travelCamera(
  stop: JourneyStop,
  { arrival, departure }: StopCameras,
  { time, usable }: Moment,
): Camera {
  const { arrivalTime, departureTime, destinationId, meeting, placeId, sourceIds } = stop;
  if (meeting?.isKnown === true) {
    const share = (time - departureTime - 0.5) / (arrivalTime - departureTime);
    return interpolateCamera(departure, arrival, smoothStep(share));
  }
  if (placeId == null || destinationId == null || departure === arrival) {
    return arrival;
  }
  const progress = smoothStep((time - departureTime) / (arrivalTime - departureTime));
  const end = placePoint(placeId);
  const curves = originPlaceIds(sourceIds).flatMap((source) =>
    isSamePlaceOrState(source, placeId) ? [] : [curveBetween(placePoint(source), end)],
  );
  const points = curves.map((curve) => pointOnCurve(curve, progress));
  const following = pointsCamera([end, ...points], usable, 1.5);
  const longest = greatest(curves.map((curve) => curve.distance));
  const width = Math.max(following.width, arrival.width, longest * 0.34);
  return interpolateCamera(
    interpolateCamera(
      departure,
      { ...following, width },
      smoothStep((time - departureTime + 0.2) / 1.1),
    ),
    arrival,
    smoothStep((time - arrivalTime + 0.55) / SETTLING_IN_SECONDS),
  );
}

type Framing = { gap?: number; narrowest: number };

type Moment = { time: number; usable: ScreenSize };
