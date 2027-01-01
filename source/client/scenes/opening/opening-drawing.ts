import type { Point } from '#source/client/motion/curves';
import type {
  OpeningNode,
  OpeningScene,
  OpeningStage,
  OpeningView,
  Painting,
} from '#source/client/scenes/opening/opening-types';
import { ribbonPath } from '#source/client/motion/curves';
import { easeOut, easeOutBack, smoothStep } from '#source/client/motion/easing';
import { sizedFrame, traceCircle } from '#source/client/scenes/camera/canvas-frame';
import { drawGlow } from '#source/client/scenes/opening/glow';
import { leafStamp } from '#source/client/scenes/opening/leaf-stamp';
import { limbColor, nightColors } from '#source/client/scenes/opening/night-colors';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';
import { drawPeople } from '#source/client/scenes/opening/opening-people';
import {
  descentAt,
  endingAt,
  litnessAt,
  openingView,
} from '#source/client/scenes/opening/opening-view';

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
  drawLeaves(painting);
  context.globalCompositeOperation = 'lighter';
  drawGrowingEnds(painting);
  drawDescendingLight(painting);
  drawEndingGlow(painting);
  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = 1;
  drawRing(painting);
  drawPeople(painting);
}

function grownLimb({ limbPoints }: OpeningNode, growth: number): ReadonlyArray<Point> {
  const end = growth * (limbPoints.length - 1);
  const whole = Math.floor(end);
  const points = limbPoints.slice(0, whole + 1);
  const point = limbPoints[whole];
  const nextPoint = limbPoints[whole + 1];
  if (point == null || nextPoint == null) {
    return points;
  }
  const rest = end - whole;
  const head = {
    x: point.x + (nextPoint.x - point.x) * rest,
    y: point.y + (nextPoint.y - point.y) * rest,
  };
  return [...points, head];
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

function drawLeaves({ frame, scene, time, view: { placed, zoom } }: Painting): void {
  const { context, scale } = frame;
  context.globalAlpha = 0.9;
  for (const leaf of scene.leaves) {
    const size = easeOutBack((time - leaf.moment) / 0.75) * leaf.size * zoom;
    if (time <= leaf.moment || size <= 0) {
      continue;
    }
    const { x, y } = placed(leaf);
    const angle = leaf.angle + Math.sin(time * 1.5 + leaf.phase) * 0.09;
    const cosine = scale * size * Math.cos(angle);
    const sine = scale * size * Math.sin(angle);
    context.setTransform(cosine, sine, -sine, cosine, scale * x, scale * y);
    context.drawImage(leafStamp(leaf.color), -1, -6, 18, 12);
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalAlpha = 1;
}

function drawLimbs({ frame, scene, time, view }: Painting): void {
  const { context } = frame;
  context.lineJoin = 'round';
  for (const node of scene.nodes.toSorted((one, other) => other.level - one.level)) {
    const growth = growthAt(node, time);
    if (growth <= 0 || node.limbPoints.length === 0) {
      continue;
    }
    const color = limbColor(litnessAt(scene, node.level, time));
    context.fillStyle = color;
    context.strokeStyle = color;
    context.fill(limbShape(node, growth, view));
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

function growthAt({ birthTime }: OpeningNode, time: number): number {
  return easeOut((time - birthTime) / openingDurations.generation);
}

function limbShape(node: OpeningNode, growth: number, { placed, zoom }: OpeningView): Path2D {
  const taper = node.startWidth + (node.endWidth - node.startWidth) * growth;
  return new Path2D(
    ribbonPath(
      grownLimb(node, growth).map((point) => placed(point)),
      node.startWidth * zoom * (0.35 + 0.65 * growth),
      Math.max(0.8, taper * zoom * (growth < 1 ? 0.5 : 1)),
    ),
  );
}
