import type { Point } from '#source/client/motion/curves';
import type { Camera } from '#source/client/scenes/camera/camera';
import type { CanvasFrame } from '#source/client/scenes/camera/canvas-frame';
import type { PlaceGroup, ShownPlaces } from '#source/client/scenes/map/map-types';
import { family } from '#source/client/family/family-store';
import { clamp } from '#source/client/motion/easing';
import { cssVariable } from '#source/client/page/dom';
import { fillCircle } from '#source/client/scenes/camera/canvas-frame';
import { sansFont, serifFont } from '#source/client/scenes/camera/canvas-text';
import { kilometersBetween, placeOf, projected } from '#source/client/scenes/journey/map-geometry';
import { areaPath, WorldOutline, worldPath } from '#source/client/scenes/journey/outline-paths';
import { sideColor, sideOf } from '#source/client/scenes/map/map-people';
import { mapCopy, stateNames } from '#source/client/texts/map-texts';

const FAINT_STATE_ZOOM = 7;
const NAMED_STATE_ZOOM = 18;
const SCALE_BAR_IN_PIXELS = 70;
const oceanPosition = [10, -37] as const;
const scaleSteps = [5, 2, 1];
const statePositions = [
  ['BA', [-11.4, -43.4]],
  ['ES', [-19.6, -40.6]],
  ['GO', [-15.9, -50]],
  ['MG', [-18.7, -44.6]],
  ['PE', [-8.35, -37.7]],
  ['PR', [-24.6, -51.4]],
  ['RJ', [-22.1, -42.6]],
  ['SE', [-10.45, -37.5]],
  ['SP', [-21.7, -49.2]],
  ['TO', [-9.2, -48.4]],
] as const;

export function drawLand(painting: MapPainting, places: ShownPlaces): void {
  const { camera, frame, zoom } = painting;
  const { context, height, width } = frame;
  context.fillStyle = cssVariable('--map-sea');
  context.fillRect(0, 0, width, height);
  context.save();
  context.translate(width / 2 - camera.x * zoom, height / 2 - camera.y * zoom);
  context.scale(zoom, zoom);
  context.lineJoin = 'round';
  context.fillStyle = cssVariable('--map-land');
  context.fill(worldPath(WorldOutline.LAND));
  strokeOutline(painting, WorldOutline.BORDERS, { color: '--map-state', width: 0.8 });
  context.fillStyle = cssVariable('--map-home');
  context.fill(worldPath(WorldOutline.BRAZIL));
  context.fill(worldPath(WorldOutline.PORTUGAL));
  drawAreas(frame, places);
  if (zoom > FAINT_STATE_ZOOM) {
    strokeOutline(painting, WorldOutline.STATES, {
      color: '--map-state',
      width: zoom > 40 ? 1.3 : 0.8,
    });
  }
  strokeOutline(painting, WorldOutline.LAND, { color: '--map-edge', width: 0.8 });
  strokeOutline(painting, WorldOutline.BRAZIL, { color: '--map-edge', width: 1.1 });
  strokeOutline(painting, WorldOutline.PORTUGAL, { color: '--map-edge', width: 1.1 });
  context.restore();
}

export function drawNames(painting: MapPainting, groups: ReadonlyArray<PlaceGroup>): void {
  const { frame, placed, zoom } = painting;
  const { context } = frame;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  drawOcean(painting);
  context.fillStyle = cssVariable('--map-name');
  if (zoom > NAMED_STATE_ZOOM && zoom < 230) {
    context.font = `600 ${sansFont(12)}`;
    for (const [state, position] of statePositions) {
      const point = placed(projected(position));
      if (isFree(frame, groups, point)) {
        context.fillText(stateNames.get(state) ?? state, point.x, point.y);
      }
    }
  }
  const shown = new Set(groups.flatMap(({ placeIds }) => placeIds.map((id) => placeOf(id).name)));
  context.font = sansFont(12);
  for (const { name, position, scale } of family().mapReferences) {
    const point = placed(projected(position));
    if (zoom < scale || shown.has(name) || !isFree(frame, groups, point)) {
      continue;
    }
    fillCircle(frame, { radius: 2, ...point }, cssVariable('--map-name'));
    context.fillText(name, point.x, point.y + 12);
  }
}

export function drawScale({ camera, frame, zoom }: MapPainting, { x, y }: Point): void {
  if (zoom < 14) {
    return;
  }
  const { context } = frame;
  const latitude = (Math.atan(Math.exp((-camera.y * Math.PI) / 180)) * 360) / Math.PI - 90;
  const kilometersPerPixel = kilometersBetween([latitude, 0], [latitude, 1]) / zoom;
  const longest = kilometersPerPixel * SCALE_BAR_IN_PIXELS;
  const power = 10 ** Math.floor(Math.log10(longest));
  const kilometers = (scaleSteps.find((step) => step * power <= longest) ?? 1) * power;
  const width = kilometers / kilometersPerPixel;
  const color = cssVariable('--map-name');
  Object.assign(context, { fillStyle: color, lineWidth: 1.5, strokeStyle: color });
  context.beginPath();
  context.moveTo(x, y - 5);
  context.lineTo(x, y);
  context.lineTo(x + width, y);
  context.lineTo(x + width, y - 5);
  context.stroke();
  context.textAlign = 'left';
  context.font = sansFont(11.5);
  context.fillText(mapCopy.kilometers(kilometers), x + width + 6, y - 3);
}

function drawAreas(frame: CanvasFrame, places: ShownPlaces): void {
  const { context } = frame;
  for (const [placeId, { visits }] of places) {
    const { area } = placeOf(placeId);
    if (area == null) {
      continue;
    }
    const side = sideOf(visits.keys());
    context.globalAlpha = 0.1;
    context.fillStyle = cssVariable(sideColor(side));
    context.fill(areaPath(area));
    context.globalAlpha = 1;
  }
}

function drawOcean({ frame, placed, zoom }: MapPainting): void {
  if (zoom > 14) {
    return;
  }
  const { context } = frame;
  const { x, y } = placed(projected(oceanPosition));
  context.fillStyle = cssVariable('--map-sea-name');
  context.font = `italic ${serifFont(clamp(zoom * 2, 14, 20))}`;
  for (const [index, word] of mapCopy.ocean.entries()) {
    context.fillText(word, x, y - 11 + index * 22);
  }
}

function isFree(
  { height, width }: CanvasFrame,
  groups: ReadonlyArray<PlaceGroup>,
  { x, y }: Point,
): boolean {
  const isInside = x > 0 && x < width && y > 0 && y < height;
  return (
    isInside &&
    !groups.some(
      (group) =>
        Math.abs(group.x - x) < 46 + group.diameter / 2 &&
        Math.abs(group.y - y) < 22 + group.diameter / 2,
    )
  );
}

function strokeOutline(
  { frame, zoom }: MapPainting,
  outline: WorldOutline,
  { color, width }: Stroke,
): void {
  const { context } = frame;
  context.lineWidth = width / zoom;
  context.strokeStyle = cssVariable(color);
  context.stroke(worldPath(outline));
}

export type MapPainting = {
  camera: Camera;
  frame: CanvasFrame;
  placed: (point: Point) => Point;
  zoom: number;
};

type Stroke = { color: string; width: number };
