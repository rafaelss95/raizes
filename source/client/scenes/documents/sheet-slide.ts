import type { Camera, PlacedCamera } from '#source/client/scenes/camera/camera';
import type { DocumentReading } from '#source/client/scenes/documents/document-drawing';
import { smoothStep } from '#source/client/motion/easing';
import { prepareCanvas } from '#source/client/scenes/camera/canvas-frame';
import { drawDocument } from '#source/client/scenes/documents/document-drawing';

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

function shiftedReading(reading: SlidingReading, screenCount: number): SlidingReading {
  const { freeCamera } = reading;
  return {
    ...reading,
    freeCamera: { ...freeCamera, x: freeCamera.x + freeCamera.width * screenCount },
  };
}

type FreelyPlaced = { freeCamera: Camera };

export type SheetSlide = {
  arrival: SlidingReading;
  departure: SlidingReading;
  isForward: boolean;
  progress: number;
};

export type SlidingReading = DocumentReading & FreelyPlaced;
