import type { OpeningNode, Painting } from '#source/client/scenes/opening/opening-types';
import { clamp, easeOutBack } from '#source/client/motion/easing';
import { fillCircle } from '#source/client/scenes/camera/canvas-frame';
import { boldSerifFont, LABEL_COLOR } from '#source/client/scenes/camera/canvas-text';
import { nightColors, sideColors } from '#source/client/scenes/opening/night-colors';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';
import { endingAt, litnessAt } from '#source/client/scenes/opening/opening-view';
import { least } from '#source/domain/extremes';

const NAME_OUTLINE_COLOR = 'rgba(16,30,25,.78)';
const NARROWEST_NAME = 0.8;
const SMALLEST_FACE = 3;
const SMALLEST_FACE_WITH_INITIALS_IN_PIXELS = 3.5;
const SMALLEST_NAME_IN_PIXELS = 10.5;
const TIGHTEST_NAME = 0.45;

export function drawPeople(painting: Painting): void {
  const { context } = painting.frame;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const node of painting.scene.rows.flat()) {
    const size = easeOutBack((painting.time - node.appearsAt) / openingDurations.reveal);
    if (painting.time < node.appearsAt || size <= 0) {
      continue;
    }
    const radius = faceRadius(node, painting.view.zoom) * size;
    drawFace(painting, node, radius);
    drawName(painting, node, radius);
  }
}

function faceRadius({ level, neighbors }: OpeningNode, zoom: number): number {
  const rooms = neighbors.map(({ distance }) => Math.max(SMALLEST_FACE, distance * 0.46));
  return Math.min(level === 0 ? 25 : 13.5, least(rooms)) * zoom;
}

function namePress({ neighbors }: OpeningNode, zoom: number): number {
  const letterSize = Math.max(SMALLEST_NAME_IN_PIXELS, 11.5 * zoom);
  const presses = neighbors.map(
    ({ distance, nameWidth }) => (distance * zoom - 3) / (nameWidth * letterSize),
  );
  return Math.min(1, least(presses));
}

function drawFace({ frame, scene, time, view }: Painting, node: OpeningNode, radius: number): void {
  const { context } = frame;
  const { x, y } = view.placed(node);
  const light = node.level === 0 ? endingAt(scene, time) : litnessAt(scene, node.level, time);
  const tone = sideColors[node.side];
  fillCircle(frame, { radius, x, y }, light > 0.5 ? tone : nightColors.night);
  context.lineWidth = Math.min(radius * 0.4, Math.max(1.1, 1.3 * view.zoom));
  context.strokeStyle = tone;
  context.stroke();
  if (radius < SMALLEST_FACE_WITH_INITIALS_IN_PIXELS) {
    return;
  }
  context.fillStyle = light > 0.5 ? nightColors.night : tone;
  context.font = boldSerifFont(radius * 0.78);
  context.fillText(node.initials, x, y + radius * 0.04);
}

function drawName({ frame, time, view }: Painting, node: OpeningNode, radius: number): void {
  const press = namePress(node, view.zoom);
  const room = clamp(((press - TIGHTEST_NAME) / (NARROWEST_NAME - TIGHTEST_NAME)) * 2);
  if (room === 0) {
    return;
  }
  const { context } = frame;
  const { x, y } = view.placed(node);
  const isRoot = node.level === 0;
  const fullSize = Math.max(SMALLEST_NAME_IN_PIXELS, (isRoot ? 14 : 11.5) * view.zoom);
  const size = fullSize * Math.max(NARROWEST_NAME, press);
  const baseline = y + radius + size * 0.85;
  context.globalAlpha = room * clamp((time - node.appearsAt - (isRoot ? 0.3 : 0.14)) / 0.5);
  context.font = boldSerifFont(size);
  context.lineWidth = 3;
  context.strokeStyle = NAME_OUTLINE_COLOR;
  context.strokeText(node.givenName, x, baseline);
  context.fillStyle = LABEL_COLOR;
  context.fillText(node.givenName, x, baseline);
  context.globalAlpha = 1;
}
