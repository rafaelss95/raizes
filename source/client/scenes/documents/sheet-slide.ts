import type { Camera, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { DocumentReading } from '#source/client/scenes/documents/document-drawing';
import { smoothStep } from '#source/client/motion/easing';
import { canvasContext, newCanvas, prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { drawDocument } from '#source/client/scenes/documents/document-drawing';

const LONGEST_FRAME_IN_MILLISECONDS = 50;
const SLIDE_IN_MILLISECONDS = 420;

export function advancedSlide(slide: ReaderSlide, elapsed: number): ReaderSlide | null {
  const step = Math.min(LONGEST_FRAME_IN_MILLISECONDS, elapsed) / SLIDE_IN_MILLISECONDS;
  const progress = slide.progress + step;
  return progress >= 1 ? null : { ...slide, progress };
}

export function drawSheetSlide(
  canvas: HTMLCanvasElement,
  { arrival, departure, isForward, progress, snapshot }: SheetSlide,
  sharpness: number,
): PlacedCamera {
  const { context, height, width } = prepareCanvas(canvas, sharpness);
  const direction = isForward ? 1 : -1;
  const passed = smoothStep(progress);
  const edge = isForward ? width * (1 - passed) : width * passed;
  const drawPart = (draw: () => void, isBeforeEdge: boolean): void => {
    context.save();
    context.beginPath();
    context.rect(isBeforeEdge ? 0 : edge, 0, isBeforeEdge ? edge : width - edge, height);
    context.clip();
    draw();
    context.restore();
  };
  drawPart(() => {
    if (snapshot == null) {
      drawDocument(canvas, shiftedReading(departure, direction * passed), sharpness);
    } else {
      context.drawImage(snapshot, -direction * passed * width, 0, width, height);
    }
  }, isForward);
  drawPart(() => {
    drawDocument(canvas, shiftedReading(arrival, direction * (passed - 1)), sharpness);
  }, !isForward);
  return { ...arrival.freeCamera, middle: height / 2 };
}

export function startedSlide(
  canvas: HTMLCanvasElement,
  { departure, earlier, sheetIndex, shownIndex }: SlideStart,
): ReaderSlide {
  const isForward = sheetIndex > shownIndex;
  if (earlier == null) {
    return { departure, isForward, progress: 0, snapshot: null };
  }
  const isReturning = earlier.snapshot == null && earlier.departure.step.targetSheet === sheetIndex;
  return isReturning
    ? { departure, isForward, progress: 1 - earlier.progress, snapshot: null }
    : { departure, isForward, progress: 0, snapshot: snapshotOf(canvas) };
}

function shiftedReading(reading: SlidingReading, screenCount: number): SlidingReading {
  const { freeCamera } = reading;
  return {
    ...reading,
    freeCamera: { ...freeCamera, x: freeCamera.x + freeCamera.width * screenCount },
  };
}

function snapshotOf(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const snapshot = newCanvas(canvas);
  canvasContext(snapshot).drawImage(canvas, 0, 0);
  return snapshot;
}

type Arriving = { arrival: SlidingReading };

type FreelyPlaced = { freeCamera: Camera };

export type ReaderSlide = {
  departure: SlidingReading;
  isForward: boolean;
  progress: number;
  snapshot: HTMLCanvasElement | null;
};

export type SheetSlide = Arriving & ReaderSlide;

type SlideStart = {
  departure: SlidingReading;
  earlier: ReaderSlide | null;
  sheetIndex: number;
  shownIndex: number;
};

type SlidingReading = DocumentReading & FreelyPlaced;
