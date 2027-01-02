import type { JourneyPainting } from '#source/client/scenes/journey/journey-types';
import { family } from '#source/client/family/family-store';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { fillCircle } from '#source/client/scenes/camera/canvas-frame';
import { sansFont, serifFont } from '#source/client/scenes/camera/canvas-text';
import { originPlaceId } from '#source/client/scenes/journey/journey-people';
import { placeOf, projected } from '#source/client/scenes/journey/map-geometry';
import { areaPath, worldPath } from '#source/client/scenes/journey/outline-paths';
import { WorldOutline } from '#source/client/scenes/journey/world-outlines';
import { nightColors } from '#source/client/scenes/opening/night-colors';
import { journeyTexts } from '#source/client/texts/journey-texts';

const AREA_COLOR = '#e5b866';
const FULL_BORDER_ZOOM = 15;
const REFERENCE_COLOR = '#a9c4b7';
const SEA_COLOR = '#8fb3ab';
const oceanPosition = [12, -38] as const;

export function drawMap(painting: JourneyPainting): void {
  const { camera, frame, middle, zoom } = painting;
  const { context, width } = frame;
  context.save();
  context.translate(width / 2 - camera.x * zoom, middle - camera.y * zoom);
  context.scale(zoom, zoom);
  context.lineJoin = 'round';
  context.fillStyle = '#21392f';
  context.fill(worldPath(WorldOutline.LAND));
  strokeOutline(painting, WorldOutline.LAND, { color: '#48685a', width: 1.1 });
  strokeOutline(painting, WorldOutline.BORDERS, { color: '#3a5749', opacity: 0.7, width: 0.8 });
  context.fillStyle = '#2b4a3c';
  context.fill(worldPath(WorldOutline.BRAZIL));
  context.fill(worldPath(WorldOutline.PORTUGAL));
  strokeOutline(painting, WorldOutline.STATES, {
    color: '#4a6c5c',
    opacity: clamp((zoom - 5) / (FULL_BORDER_ZOOM - 5)) * 0.85,
    width: 0.8,
  });
  strokeOutline(painting, WorldOutline.BRAZIL, { color: '#5b7f6d', width: 1.1 });
  strokeOutline(painting, WorldOutline.PORTUGAL, { color: '#5b7f6d', width: 1 });
  drawAreas(painting);
  context.restore();
}

export function drawMapNames({ frame, placed, zoom }: JourneyPainting): void {
  const { context, height, width } = frame;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const sea = clamp((26 - zoom) / 12);
  if (sea > 0) {
    const { x, y } = placed(projected(oceanPosition));
    context.globalAlpha = sea * 0.5;
    context.fillStyle = SEA_COLOR;
    context.font = `italic ${serifFont(clamp(zoom * 1.8, 13, 22))}`;
    context.fillText(journeyTexts.ocean, x, y);
    context.globalAlpha = 1;
  }
  for (const { name, position, scale } of family().mapReferences) {
    const opacity = clamp((zoom - scale) / (scale * 0.3));
    const { x, y } = placed(projected(position));
    const isInside = x >= -60 && x <= width + 60 && y >= 0 && y <= height;
    if (opacity === 0 || !isInside) {
      continue;
    }
    context.globalAlpha = opacity * 0.62;
    fillCircle(frame, { radius: 2, x, y }, REFERENCE_COLOR);
    context.font = sansFont(12);
    context.fillText(name, x, y + 12);
    context.globalAlpha = 1;
  }
}

function areaLight({ ending, scene, stop, time }: JourneyPainting, placeId: string): AreaLight {
  const visit = scene.stops.find(({ sourceIds }) =>
    sourceIds.some((id) => originPlaceId(id) === placeId),
  );
  if (visit == null) {
    return { brightness: 0.55, litness: ending };
  }
  const isCurrent = stop === visit && time < visit.arrivalTime;
  return {
    brightness: isCurrent ? 1 : 0.55,
    litness: smoothStep((time - visit.startTime - 0.5) / 0.9),
  };
}

function drawAreas(painting: JourneyPainting): void {
  const { context } = painting.frame;
  for (const placeId of painting.scene.places.keys()) {
    const { area } = placeOf(placeId);
    const { brightness, litness } = areaLight(painting, placeId);
    if (area == null || litness <= 0) {
      continue;
    }
    context.globalAlpha = litness * brightness * 0.5;
    context.fillStyle = AREA_COLOR;
    context.fill(areaPath(area));
    context.globalAlpha = litness * brightness;
    context.lineWidth = 1.3 / painting.zoom;
    context.setLineDash([5 / painting.zoom, 4 / painting.zoom]);
    context.strokeStyle = nightColors.light;
    context.stroke(areaPath(area));
    context.setLineDash([]);
    context.globalAlpha = 1;
  }
}

function strokeOutline(
  { frame, zoom }: JourneyPainting,
  outline: WorldOutline,
  { color, opacity = 1, width }: Stroke,
): void {
  const { context } = frame;
  context.globalAlpha = opacity;
  context.lineWidth = width / zoom;
  context.strokeStyle = color;
  context.stroke(worldPath(outline));
  context.globalAlpha = 1;
}

type AreaLight = { brightness: number; litness: number };

type Stroke = { color: string; opacity?: number; width: number };
