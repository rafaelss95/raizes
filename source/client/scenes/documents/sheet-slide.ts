import type { Camera, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { DocumentReading } from '#source/client/scenes/documents/document-drawing';
import { smoothStep } from '#source/client/motion/easing';
import { prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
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
  { arrival, departure, isForward, progress }: SheetSlide,
  sharpness: number,
): PlacedCamera {
  const { context, height, width } = prepareCanvas(canvas, sharpness);
  const direction = isForward ? 1 : -1;
  const passed = smoothStep(progress);
  const edge = isForward ? width * (1 - passed) : width * passed;
  const drawPart = (reading: SlidingReading, shift: number, isBeforeEdge: boolean): void => {
    context.save();
    context.beginPath();
    context.rect(isBeforeEdge ? 0 : edge, 0, isBeforeEdge ? edge : width - edge, height);
    context.clip();
    drawDocument(canvas, shiftedReading(reading, shift), sharpness);
    context.restore();
  };
  drawPart(departure, direction * passed, isForward);
  drawPart(arrival, direction * (passed - 1), !isForward);
  return { ...arrival.freeCamera, middle: height / 2 };
}

export function startedSlide(
  departure: SlidingReading,
  sheetIndex: number,
  { earlier, shownIndex }: SlideBefore,
): ReaderSlide {
  const isReturning = earlier?.departure.step.targetSheet === sheetIndex;
  return {
    departure,
    isForward: sheetIndex > shownIndex,
    progress: isReturning ? 1 - earlier.progress : 0,
  };
}

function shiftedReading(reading: SlidingReading, screenCount: number): SlidingReading {
  const { freeCamera } = reading;
  return {
    ...reading,
    freeCamera: { ...freeCamera, x: freeCamera.x + freeCamera.width * screenCount },
  };
}

type Arriving = { arrival: SlidingReading };

type FreelyPlaced = { freeCamera: Camera };

export type ReaderSlide = { departure: SlidingReading; isForward: boolean; progress: number };

export type SheetSlide = Arriving & ReaderSlide;

type SlideBefore = { earlier: ReaderSlide | null; shownIndex: number };

export type SlidingReading = DocumentReading & FreelyPlaced;
