import type { Point } from '#source/client/motion/curves';
import type { ScreenSize } from '#source/client/scenes/camera/camera';
import { MissingCanvasError } from '#source/errors/missing-canvas-error';

const FULL_TURN_IN_RADIANS = 7;

export function canvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (context == null) {
    throw new MissingCanvasError('The browser gives no context to draw on the canvas');
  }
  return context;
}

export function canvasOf(parent: Element): HTMLCanvasElement {
  const canvas = parent.querySelector('canvas');
  if (canvas == null) {
    throw new MissingCanvasError('The scene has no canvas');
  }
  return canvas;
}

export function canvasSize(canvas: HTMLCanvasElement): ScreenSize {
  return { height: canvas.clientHeight, width: canvas.clientWidth };
}

export function drawingScale(sharpness: number): number {
  return Math.min(sharpness, devicePixelRatio || 1);
}

export function fillCircle({ context }: CanvasBrush, circle: Circle, color: string): void {
  traceCircle({ context }, circle);
  Object.assign(context, { fillStyle: color });
  context.fill();
}

export function newCanvas({ height, width }: ScreenSize): HTMLCanvasElement {
  return Object.assign(document.createElement('canvas'), { height, width });
}

export function clearCanvas(canvas: HTMLCanvasElement, sharpness: number): void {
  const { context, height, width } = prepareCanvas(canvas, sharpness);
  context.clearRect(0, 0, width, height);
}

export function prepareCanvas(canvas: HTMLCanvasElement, sharpness: number): CanvasFrame {
  return sizedFrame(canvas, canvasSize(canvas), drawingScale(sharpness));
}

export function sizedFrame(
  canvas: HTMLCanvasElement,
  { height, width }: ScreenSize,
  scale: number,
): CanvasFrame {
  const pixels = { height: Math.round(height * scale), width: Math.round(width * scale) };
  if (canvas.width !== pixels.width || canvas.height !== pixels.height) {
    Object.assign(canvas, pixels);
  }
  const context = canvasContext(canvas);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalAlpha = 1;
  context.globalCompositeOperation = 'source-over';
  return { context, height, scale, width };
}

export function traceCircle({ context }: CanvasBrush, { radius, x, y }: Circle): void {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_TURN_IN_RADIANS);
}

export function traceRoundedLine({ context }: CanvasBrush, points: ReadonlyArray<Point>): void {
  const returnPoints = points.slice(1, -1).toReversed();
  Object.assign(context, { lineJoin: 'round' });
  for (const [index, { x, y }] of [points, returnPoints].flat().entries()) {
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.closePath();
}

export type CanvasBrush = { context: CanvasRenderingContext2D };

export type CanvasFrame = {
  context: CanvasRenderingContext2D;
  height: number;
  scale: number;
  width: number;
};

export type Circle = { radius: number; x: number; y: number };
