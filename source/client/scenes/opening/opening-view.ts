import type {
  OpeningScene,
  OpeningView,
  SceneBox,
  StageSpace,
} from '#source/client/scenes/opening/opening-types';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';

const PHONE_WIDTH_IN_PIXELS = 720;
const emptyBox: SceneBox = { bottom: 0, left: 0, right: 0, top: 0 };

export function endingAt({ arrival }: OpeningScene, time: number): number {
  return smoothStep((time - arrival) / 0.7);
}

export function litnessAt(scene: OpeningScene, level: number, time: number): number {
  return scene.depth === 0 ? 0 : smoothStep(descentAt(scene, level, time));
}

export function descentAt({ depth, light }: OpeningScene, level: number, time: number): number {
  return (time - light - (depth - level) * openingDurations.descent) / openingDurations.descent;
}

export function openingGlowOpacity(scene: OpeningScene, time: number): number {
  return 0.35 * smoothStep(time / 3) + 0.65 * endingAt(scene, time);
}

export function openingView(
  scene: OpeningScene,
  time: number,
  { footer, height, top, width }: StageSpace,
): OpeningView {
  const box = visibleBox(scene, time);
  const halfWidth = Math.max(Math.abs(box.left), Math.abs(box.right));
  const fitting = Math.min(
    (width - 12) / (halfWidth * 2),
    (height - top - footer) / (box.bottom - box.top),
    width > PHONE_WIDTH_IN_PIXELS ? 2.1 : 2.3,
  );
  const zoom = fitting * (1 + 0.05 * (1 - smoothStep(time / 1.5)));
  const nameSize = Math.max(10.5, 14 * zoom);
  const missing = Math.max(0, 25 * zoom + nameSize * 1.42 - box.bottom * zoom);
  const offsetY = height - footer - missing - box.bottom * zoom;
  return { placed: ({ x, y }) => ({ x: width / 2 + x * zoom, y: offsetY + y * zoom }), zoom };
}

function visibleBox({ boxes, depth }: OpeningScene, time: number): SceneBox {
  const grown = (time - openingDurations.beginning + 0.25) / openingDurations.generation;
  const reach = clamp(grown, 0, depth);
  const level = Math.floor(reach);
  const blend = smoothStep(reach - level);
  const box = boxes[level] ?? emptyBox;
  const next = boxes[Math.min(level + 1, depth)] ?? box;
  const between = (first: number, second: number): number => first + (second - first) * blend;
  return {
    bottom: between(box.bottom, next.bottom),
    left: between(box.left, next.left),
    right: between(box.right, next.right),
    top: between(box.top, next.top),
  };
}
