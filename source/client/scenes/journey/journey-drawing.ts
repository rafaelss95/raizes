import type { Camera, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { PlaceGroup } from '#source/client/scenes/journey/journey-places';
import type {
  JourneyCameras,
  JourneyPainting,
  JourneyScene,
} from '#source/client/scenes/journey/journey-types';
import { smoothStep } from '#source/client/motion/easing';
import { prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { journeyCamera } from '#source/client/scenes/journey/journey-cameras';
import { drawEncounter } from '#source/client/scenes/journey/journey-encounter';
import { drawMap, drawMapNames } from '#source/client/scenes/journey/journey-map';
import { drawPaths } from '#source/client/scenes/journey/journey-paths';
import { drawPlaces } from '#source/client/scenes/journey/journey-places';
import { drawTravelers } from '#source/client/scenes/journey/journey-travelers';

export function drawJourney(canvas: HTMLCanvasElement, moment: JourneyMoment): DrawnJourney {
  const painting = journeyPainting(canvas, moment);
  const { camera, frame, middle, stop } = painting;
  frame.context.clearRect(0, 0, frame.width, frame.height);
  drawMap(painting);
  drawMapNames(painting);
  drawPaths(painting);
  const groups = drawPlaces(painting);
  if (stop?.meeting != null && !painting.isFree) {
    drawEncounter(painting, stop, stop.meeting);
  } else if (stop != null && !painting.isFree) {
    drawTravelers(painting, stop);
  }
  return { camera: { ...camera, middle }, groups };
}

function journeyPainting(
  canvas: HTMLCanvasElement,
  { cameras, chosenPlaceId, freeCamera, scene, sharpness, time }: JourneyMoment,
): JourneyPainting {
  const frame = prepareCanvas(canvas, sharpness);
  const camera = freeCamera ?? journeyCamera(scene, cameras, time);
  const { middle } = cameras;
  const zoom = frame.width / camera.width;
  return {
    camera,
    chosenPlaceId,
    ending: smoothStep((time - scene.pullBackTime - 0.6) / 1.2),
    frame,
    isFree: freeCamera != null,
    middle,
    placed: ({ x, y }) => ({
      x: frame.width / 2 + (x - camera.x) * zoom,
      y: middle + (y - camera.y) * zoom,
    }),
    scene,
    stop: scene.stops.find((stop) => time >= stop.startTime && time < stop.endTime) ?? null,
    time,
    zoom,
  };
}

export type DrawnJourney = { camera: PlacedCamera; groups: ReadonlyArray<PlaceGroup> };

export type JourneyMoment = {
  cameras: JourneyCameras;
  chosenPlaceId: string | null;
  freeCamera: Camera | null;
  scene: JourneyScene;
  sharpness: number;
  time: number;
};
