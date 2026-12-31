import type {
  DocumentLine,
  DocumentPassage,
  DocumentSheet,
  FamilyDocument,
} from '#source/client/family/family-types';
import type { Camera, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';
import type { PlaceMark } from '#source/client/scenes/documents/place-mark';
import type { ReadingScript, ReadingStep } from '#source/client/scenes/documents/reading-script';
import type { SheetPicture } from '#source/client/scenes/documents/sheet-drawing';
import type { LineBox, LineEdges } from '#source/client/scenes/documents/sheet-geometry';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { drawPlaceMark, isMarkedLine } from '#source/client/scenes/documents/place-mark';
import {
  lineProgress,
  stepCamera,
  StepKind,
  stepProgress,
} from '#source/client/scenes/documents/reading-script';
import { drawPageTurn, drawSheet } from '#source/client/scenes/documents/sheet-drawing';
import { lineEdgesAt, onSheet } from '#source/client/scenes/documents/sheet-geometry';
import { pictureFor } from '#source/client/scenes/documents/sheet-pictures';
import { drawGlow } from '#source/client/scenes/opening/glow';
import { MissingSheetError } from '#source/errors/missing-sheet-error';

const CORNER_IN_PIXELS = 18;
const INK_COLOR = '#ffdf95';
const NAME_INK_COLOR = '#ffbf52';
const TABLE_COLOR = '#040404';

export function drawDocument(
  canvas: HTMLCanvasElement,
  reading: DocumentReading,
  sharpness: number,
): PlacedCamera {
  const frame = prepareCanvas(canvas, sharpness);
  const { context, height, width } = frame;
  const { freeCamera, step, time } = reading;
  const camera = freeCamera ?? stepCamera(step, time);
  const scale = width / camera.width;
  context.fillStyle = TABLE_COLOR;
  context.fillRect(0, 0, width, height);
  context.save();
  context.translate(width / 2 - camera.x * scale, height / 2 - camera.y * scale);
  context.scale(scale, scale);
  context.imageSmoothingQuality = 'high';
  drawStep(frame, reading, canvas.width / camera.width);
  const { familyDocument, mark } = reading;
  if (mark != null) {
    const { sheetIndex } = step;
    drawPlaceMark(frame, { familyDocument, mark, pixel: 1 / scale, sheetIndex });
  }
  context.restore();
  return { ...camera, middle: height / 2 };
}

function drawLine(
  brush: CanvasBrush,
  sheet: DocumentSheet,
  line: DocumentLine,
  progress: number,
): void {
  const { context } = brush;
  const { 0: startX, 3: endX } = line.box;
  const inkEndX = startX + (endX - startX) * progress;
  const isReading = progress < 1;
  context.globalCompositeOperation = 'multiply';
  context.globalAlpha = isReading ? 0.8 : 0.42;
  context.fillStyle = INK_COLOR;
  fillInk(brush, sheet, { box: line.box, endX: inkEndX, margin: 0, startX });
  context.globalAlpha = 0.9;
  context.fillStyle = NAME_INK_COLOR;
  for (const { end, start } of line.names ?? []) {
    const seen = clamp((inkEndX - start) / (end - start));
    if (seen > 0) {
      const nameEndX = start + (end - start) * seen;
      fillInk(brush, sheet, { box: line.box, endX: nameEndX, margin: 2, startX: start });
    }
  }
  if (isReading) {
    const { bottom, top } = lineEdgesAt(line.box, inkEndX);
    context.globalCompositeOperation = 'lighter';
    drawGlow(brush, {
      size: 220,
      strength: 0.5,
      x: onSheet(sheet, inkEndX),
      y: (top + bottom) / 2,
    });
  }
  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = 1;
}

function drawPassage(brush: CanvasBrush, reading: DocumentReading, sheet: DocumentSheet): void {
  const { familyDocument, mark, script, step, time } = reading;
  const { passageIndex } = step;
  const passage = familyDocument.passages[passageIndex];
  if (passage == null) {
    return;
  }
  const marked = (mark?.places ?? []).filter((place) => place.passage === passageIndex);
  shadeAround(brush, sheet, { focus: focusAt(step, time), passage });
  for (const [lineIndex, line] of passage.lines.entries()) {
    const progress = lineProgress(script, { lineIndex, passageIndex }, time);
    const isInked = marked.length === 0 || isMarkedLine(marked, passageIndex, lineIndex);
    if (progress > 0 && isInked) {
      drawLine(brush, sheet, line, progress);
    }
  }
}

function drawStep(brush: CanvasBrush, reading: DocumentReading, detail: number): void {
  const { step, time } = reading;
  const { context } = brush;
  const picture = pictureOf(reading, step.sheetIndex, detail);
  const progress = stepProgress(step, time);
  switch (step.kind) {
    case StepKind.APPROACH:
      drawSheet(brush, picture);
      break;
    case StepKind.ARRIVE:
      context.globalAlpha = smoothStep(progress * 1.6);
      drawSheet(brush, picture);
      context.globalAlpha = 1;
      break;
    case StepKind.LINE:
    case StepKind.PULL_BACK:
      drawSheet(brush, picture);
      break;
    case StepKind.TURN:
      drawPageTurn(brush, {
        from: picture,
        progress: smoothStep(clamp((progress - 0.3) / 0.62)),
        to: pictureOf(reading, step.targetSheet, detail),
      });
      return;
  }
  drawPassage(brush, reading, picture.sheet);
}

function fillInk(
  { context }: CanvasBrush,
  sheet: DocumentSheet,
  { box, endX, margin, startX }: Ink,
): void {
  const start: LineEdges = lineEdgesAt(box, startX);
  const end: LineEdges = lineEdgesAt(box, endX);
  context.beginPath();
  context.moveTo(onSheet(sheet, startX), start.top - margin);
  context.lineTo(onSheet(sheet, endX), end.top - margin);
  context.lineTo(onSheet(sheet, endX), end.bottom + margin);
  context.lineTo(onSheet(sheet, startX), start.bottom + margin);
  context.closePath();
  context.fill();
}

function focusAt(step: ReadingStep, time: number): number {
  const progress = smoothStep(stepProgress(step, time));
  switch (step.kind) {
    case StepKind.APPROACH:
      return progress;
    case StepKind.ARRIVE:
      return 0;
    case StepKind.LINE:
      return 1;
    case StepKind.PULL_BACK:
      return 1 - 0.25 * progress;
    case StepKind.TURN:
      return 0;
  }
}

function pictureOf(
  { familyDocument, images }: DocumentReading,
  index: number,
  detail: number,
): SheetPicture {
  const sheet = familyDocument.sheets[index];
  const image = pictureFor(images[index] ?? [], (sheet?.width ?? 0) * detail);
  if (image == null || sheet == null) {
    throw new MissingSheetError('The document has no picture of this sheet');
  }
  return { image, index, sheet };
}

function shadeAround(
  { context }: CanvasBrush,
  sheet: DocumentSheet,
  { focus, passage }: Shade,
): void {
  const [startX, startY, endX, endY] = passage.box;
  const { height, width } = sheet;
  context.beginPath();
  context.rect(-width, -height, width * 3, height * 3);
  context.roundRect(onSheet(sheet, startX), startY, endX - startX, endY - startY, CORNER_IN_PIXELS);
  Object.assign(context, { fillStyle: `rgba(6,4,2,${String(0.66 * focus)})` });
  context.fill('evenodd');
}

export type DocumentReading = {
  familyDocument: FamilyDocument;
  freeCamera: Camera | null;
  images: ReadonlyArray<SheetImage>;
  mark: PlaceMark | null;
  script: ReadingScript;
  step: ReadingStep;
  time: number;
};

type Ink = { box: LineBox; endX: number; margin: number; startX: number };

type Shade = { focus: number; passage: DocumentPassage };
