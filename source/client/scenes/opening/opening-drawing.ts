import type { Point } from '#source/client/motion/curves';
import type {
  OpeningScene,
  OpeningStage,
  Painting,
} from '#source/client/scenes/opening/opening-types';
import { easeOut, smoothStep } from '#source/client/motion/easing';
import { sizedFrame, traceCircle } from '#source/client/scenes/camera/canvas-frame';
import { drawGlow } from '#source/client/scenes/opening/glow';
import { nightColors } from '#source/client/scenes/opening/night-colors';
import { drawFoliage } from '#source/client/scenes/opening/opening-foliage';
import { drawLimbs, grownLimb, growthAt } from '#source/client/scenes/opening/opening-limbs';
import { drawPeople } from '#source/client/scenes/opening/opening-people';
import { descentAt, endingAt, openingView } from '#source/client/scenes/opening/opening-view';

const LIGHT_TRAIL_LENGTH = 9;
const origin: Point = { x: 0, y: 0 };

export function drawOpeningFrame(scene: OpeningScene, time: number, stage: OpeningStage): void {
  const frame = sizedFrame(stage.canvas, stage, stage.scale);
  const { context, height, width } = frame;
  const painting: Painting = { frame, scene, time, view: openingView(scene, time, stage) };
  context.clearRect(0, 0, width, height);
  context.globalCompositeOperation = 'lighter';
  drawPollen(painting);
  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = 1;
  drawLimbs(painting);
  drawFoliage(painting, stage);
  context.globalCompositeOperation = 'lighter';
  drawGrowingEnds(painting);
  drawDescendingLight(painting);
  drawEndingGlow(painting);
  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = 1;
  drawRing(painting);
  drawPeople(painting);
}

function drawDescendingLight({ frame, scene, time, view: { placed, zoom } }: Painting): void {
  const size = Math.max(zoom, 0.8);
  for (const { level, limbPoints } of scene.nodes) {
    const progress = descentAt(scene, level, time);
    if (progress <= 0 || progress >= 1.25) {
      continue;
    }
    for (let index = 0; index < LIGHT_TRAIL_LENGTH; index += 1) {
      const part = progress - index * 0.045;
      const point = limbPoints[Math.round((1 - smoothStep(part)) * (limbPoints.length - 1))];
      if (part < 0 || part > 1 || point == null) {
        continue;
      }
      const strength = 0.95 - index * 0.1;
      drawGlow(frame, { ...placed(point), size: (34 - index * 2.4) * size, strength });
    }
  }
}

function drawEndingGlow({ frame, scene, time, view: { placed, zoom } }: Painting): void {
  const ending = endingAt(scene, time);
  if (ending > 0) {
    const size = 330 * Math.max(zoom, 0.8) * (0.7 + 0.3 * ending);
    const strength = 0.62 * ending * (0.9 + 0.1 * Math.sin(time * 2));
    drawGlow(frame, { ...placed(origin), size, strength });
  }
}

function drawGrowingEnds({ frame, scene, time, view: { placed, zoom } }: Painting): void {
  for (const node of scene.nodes) {
    const growth = growthAt(node, time);
    const head = growth > 0 && growth < 1 ? grownLimb(node, growth).at(-1) : null;
    if (head != null) {
      drawGlow(frame, { ...placed(head), size: 44 * Math.min(zoom, 1.5), strength: 0.75 });
    }
  }
}

function drawPollen({ frame, scene, time }: Painting): void {
  const { height, width } = frame;
  for (const { phase, size, speed, x, y } of scene.pollenGrains) {
    const top = (y * height - time * speed) % height;
    drawGlow(frame, {
      size: size * 2.2,
      strength: (0.2 + 0.3 * Math.sin(time * 1.2 + phase) ** 2) * smoothStep(time / 2),
      x: x * width + Math.sin(time * 0.6 + phase) * 16,
      y: top < 0 ? top + height : top,
    });
  }
}

function drawRing({ frame, scene, time, view: { placed, zoom } }: Painting): void {
  const { context } = frame;
  const progress = (time - scene.arrival) / 1.3;
  if (scene.depth === 0 || progress <= 0 || progress >= 1) {
    return;
  }
  context.strokeStyle = nightColors.light;
  context.globalAlpha = (1 - progress) * 0.8;
  context.lineWidth = 2;
  traceCircle(frame, { ...placed(origin), radius: 26 * zoom + easeOut(progress) * 210 });
  context.stroke();
  context.globalAlpha = 1;
}
