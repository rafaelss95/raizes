import type { Point } from '#source/client/motion/curves';
import type { PlacedCamera } from '#source/client/scenes/camera/camera';
import type { DocumentReading } from '#source/client/scenes/documents/document-drawing';
import { prepareCanvas, traceCircle } from '#source/client/scenes/camera/canvas-frame';
import { drawDocument } from '#source/client/scenes/documents/document-drawing';

const CLOSEST_WIDTH_IN_PIXELS = 260;
const ENLARGEMENT = 1.7;
const LENS_COLOR = '#f6e3b4';
const LENS_RADIUS_IN_PIXELS = 140;
const LENS_SHARE = 0.3;

export function drawReadingLens(
  canvas: HTMLCanvasElement,
  { camera, point, reading, sharpness }: Lens,
): void {
  const { context, height, width } = prepareCanvas(canvas, sharpness);
  const lensWidth = Math.max(camera.width / ENLARGEMENT, CLOSEST_WIDTH_IN_PIXELS);
  if (lensWidth >= camera.width) {
    return;
  }
  const distanceX = (point.x - width / 2) / width;
  const distanceY = (point.y - camera.middle) / width;
  const shift = camera.width - lensWidth;
  const freeCamera = {
    width: lensWidth,
    x: camera.x + distanceX * shift,
    y: camera.y + distanceY * shift,
  };
  const radius = Math.min(LENS_RADIUS_IN_PIXELS, Math.min(height, width) * LENS_SHARE);
  const circle = { radius, x: point.x, y: point.y };
  context.save();
  context.shadowBlur = 28;
  context.shadowColor = 'rgba(0,0,0,0.65)';
  context.fillStyle = LENS_COLOR;
  traceCircle({ context }, circle);
  context.fill();
  context.restore();
  context.save();
  traceCircle({ context }, circle);
  context.clip();
  drawDocument(canvas, { ...reading, freeCamera }, sharpness);
  context.restore();
  context.save();
  context.lineWidth = 3;
  context.strokeStyle = LENS_COLOR;
  traceCircle({ context }, circle);
  context.stroke();
  context.restore();
}

type Lens = { camera: PlacedCamera; point: Point; reading: DocumentReading; sharpness: number };
