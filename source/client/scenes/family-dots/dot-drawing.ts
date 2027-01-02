import type { DotFilm, SceneDot } from '#source/client/scenes/family-dots/dot-film';
import type { PlacedGroup } from '#source/client/scenes/family-dots/dot-layout';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { DotTone } from '#source/client/scenes/family-dots/dot-film';
import { dotCountText } from '#source/client/texts/family-dots-texts';

const CENTER_ALIGNMENT = 'center';
const CHOSEN_RING_IN_PIXELS = 5;
const COUNT_FONT = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const COUNT_LINE_IN_PIXELS = 16;
const FADE_SPEED = 3;
const FULL_TURN_IN_RADIANS = Math.PI + Math.PI;
const GOLDEN_SHARE = 0.618;
const LABEL_FONT = '500 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const SHARPNESS = 2;
const SPREAD = 0.5;
const toneColors = {
  [DotTone.CREAM]: '#f6eedd',
  [DotTone.DIM]: '#5d7469',
  [DotTone.FATHER]: '#94b7a0',
  [DotTone.GOLD]: '#f3cf86',
  [DotTone.MOTHER]: '#d3a27f',
} satisfies Record<DotTone, string>;

export function drawDots(canvas: HTMLCanvasElement, moment: DotMoment): void {
  const { chosenId, film, position } = moment;
  const { context, height, width } = prepareCanvas(canvas, SHARPNESS);
  const index = Math.floor(position);
  const progress = position - index;
  const from = film.scenes[index];
  const to = film.scenes[index + 1] ?? from;
  context.clearRect(0, 0, width, height);
  if (from == null || to == null) {
    return;
  }
  const dots = from.dots.map((dot, order) =>
    movedDot(dot, to.dots[order] ?? dot, { order, progress }),
  );
  drawTones(context, dots, from.dots, 1);
  drawTones(context, dots, to.dots, smoothStep(progress));
  drawLabels(context, from.groups, 1 - progress * FADE_SPEED);
  drawLabels(context, to.groups, 1 - (1 - progress) * FADE_SPEED);
  const chosen = dots[film.ids.indexOf(chosenId ?? '')];
  if (chosen != null) {
    drawRing(context, chosen);
  }
  context.globalAlpha = 1;
}

function drawLabels(
  context: CanvasRenderingContext2D,
  groups: ReadonlyArray<PlacedGroup>,
  opacity: number,
): void {
  Object.assign(context, { globalAlpha: clamp(opacity), textAlign: CENTER_ALIGNMENT });
  const named = opacity > 0 ? groups.filter(({ group }) => group.name.length > 0) : [];
  for (const { group, label } of named) {
    Object.assign(context, { fillStyle: toneColors[DotTone.GOLD], font: COUNT_FONT });
    context.fillText(dotCountText(group.ids.length), label.x, label.y);
    Object.assign(context, { fillStyle: toneColors[DotTone.CREAM], font: LABEL_FONT });
    context.fillText(group.name, label.x, label.y + COUNT_LINE_IN_PIXELS);
  }
}

function drawRing(context: CanvasRenderingContext2D, { radius, x, y }: SceneDot): void {
  Object.assign(context, { globalAlpha: 1, lineWidth: 2, strokeStyle: toneColors[DotTone.GOLD] });
  context.beginPath();
  context.arc(x, y, radius + CHOSEN_RING_IN_PIXELS, 0, FULL_TURN_IN_RADIANS);
  context.stroke();
}

function drawTones(
  context: CanvasRenderingContext2D,
  dots: ReadonlyArray<SceneDot>,
  tones: ReadonlyArray<SceneDot>,
  opacity: number,
): void {
  for (const tone of opacity === 0 ? [] : Object.values(DotTone)) {
    Object.assign(context, { fillStyle: toneColors[tone], globalAlpha: opacity });
    context.beginPath();
    for (const { radius, x, y } of dots.filter((_dot, order) => tones[order]?.tone === tone)) {
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, FULL_TURN_IN_RADIANS);
    }
    context.fill();
  }
}

function movedDot(from: SceneDot, to: SceneDot, { order, progress }: DotStep): SceneDot {
  const wait = ((order * GOLDEN_SHARE) % 1) * SPREAD;
  const share = smoothStep((progress - wait) / (1 - SPREAD));
  return {
    radius: from.radius + (to.radius - from.radius) * share,
    tone: from.tone,
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
  };
}

type DotMoment = { chosenId: string | null; film: DotFilm; position: number };

type DotStep = { order: number; progress: number };
