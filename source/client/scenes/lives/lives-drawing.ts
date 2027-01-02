import type { ScreenSize } from '#source/client/scenes/camera/camera';
import type { LaneLife, LivesInLanes } from '#source/client/scenes/lives/life-lanes';
import { FamilySide } from '#source/client/family/family-types';
import { prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { least } from '#source/domain/extremes';

const CENTER = 0.5;
const CENTER_LINE_COLOR = 'rgb(243 207 134 / 55%)';
const CHOSEN_COLOR = '#f3cf86';
const DIM_COLOR = '#3f574b';
const LABEL_COLOR = 'rgb(246 238 221 / 50%)';
const LABEL_FONT = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const LABEL_LEFT_IN_PIXELS = 12;
const LABELS_WIDTH_IN_PIXELS = 92;
const LINE_SHARE = 0.55;
const OTHER_COLOR = '#f6eedd';
const PIXELS_PER_YEAR = 5.6;
const SHARPNESS = 2;
const THICKEST_IN_PIXELS = 5;
const TOUCH_REACH_IN_PIXELS = 16;
const YEARS_BETWEEN_LABELS = 25;
const litColors = {
  [FamilySide.FATHER]: '#a9cdb5',
  [FamilySide.MOTHER]: '#e2b08c',
} satisfies Record<FamilySide, string>;

export function drawLives(canvas: HTMLCanvasElement, moment: LivesMoment): void {
  const { chosenId, lanes, last, year } = moment;
  const frame = prepareCanvas(canvas, SHARPNESS);
  const { context, height, width } = frame;
  const { thickness, xOf, yOf } = livesPlace(lanes, { height, width }, year);
  context.clearRect(0, 0, width, height);
  drawLabels(context, { height, width }, { last, year });
  const ends = { from: year - height / PIXELS_PER_YEAR, to: year + height / PIXELS_PER_YEAR };
  const seen = lanes.lives.filter(({ span }) => span.to > ends.from && span.from < ends.to);
  for (const life of seen) {
    const { from, id, to } = life.span;
    const x = xOf(life) - thickness * CENTER;
    const length = Math.max((to - from) * PIXELS_PER_YEAR, thickness);
    Object.assign(context, { fillStyle: id === chosenId ? CHOSEN_COLOR : lifeColor(life, year) });
    context.beginPath();
    context.roundRect(x, yOf(from), thickness, length, thickness * CENTER);
    context.fill();
  }
}

export function lifeAt(lanes: LivesInLanes, { point, size, year }: LifeTouch): string | null {
  const { xOf, yOf } = livesPlace(lanes, size, year);
  const distances = lanes.lives.map((life) => {
    const away = Math.max(yOf(life.span.from) - point.y, point.y - yOf(life.span.to), 0);
    return Math.hypot(xOf(life) - point.x, away);
  });
  const distance = distances.length === 0 ? TOUCH_REACH_IN_PIXELS : least(distances);
  return distance < TOUCH_REACH_IN_PIXELS
    ? (lanes.lives[distances.indexOf(distance)]?.span.id ?? null)
    : null;
}

function drawLabels(
  context: CanvasRenderingContext2D,
  { height, width }: ScreenSize,
  { last, year }: LabelYears,
): void {
  const middle = height * CENTER;
  const reach = middle / PIXELS_PER_YEAR;
  const first = Math.ceil((year - reach) / YEARS_BETWEEN_LABELS) * YEARS_BETWEEN_LABELS;
  Object.assign(context, { fillStyle: LABEL_COLOR, font: LABEL_FONT, textAlign: 'left' });
  for (let each = first; each <= Math.min(last, year + reach); each += YEARS_BETWEEN_LABELS) {
    context.fillText(String(each), LABEL_LEFT_IN_PIXELS, middle + (each - year) * PIXELS_PER_YEAR);
  }
  Object.assign(context, { fillStyle: CENTER_LINE_COLOR });
  context.fillRect(0, middle, width, 1);
}

function lifeColor({ span: { from, side, to } }: LaneLife, year: number): string {
  if (from > year || to < year) {
    return DIM_COLOR;
  }
  return side == null ? OTHER_COLOR : litColors[side];
}

function livesPlace({ count }: LivesInLanes, { height, width }: ScreenSize, year: number): Place {
  const room = width - LABELS_WIDTH_IN_PIXELS;
  const lane = Math.min(THICKEST_IN_PIXELS / LINE_SHARE, room / Math.max(count, 1));
  const left = (width - lane * count) * CENTER;
  return {
    thickness: lane * LINE_SHARE,
    xOf: (life) => left + (life.lane + CENTER) * lane,
    yOf: (each) => height * CENTER + (each - year) * PIXELS_PER_YEAR,
  };
}

type CanvasPoint = { x: number; y: number };

type LabelYears = { last: number; year: number };

type LifeTouch = { point: CanvasPoint; size: ScreenSize; year: number };

type LivesMoment = LabelYears & LivesShown;

type LivesShown = { chosenId: string | null; lanes: LivesInLanes };

type Place = { thickness: number; xOf: (life: LaneLife) => number; yOf: (year: number) => number };
