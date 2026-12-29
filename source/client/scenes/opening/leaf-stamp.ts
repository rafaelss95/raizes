import { canvasContext, newCanvas } from '#source/client/scenes/camera/canvas-frame';

const LEAF_OUTLINE = 'M0 0C3.5-4.6 10-5.200 16 0 10 5.200 3.500 4.600 0 0Z';
const stamps = new Map<string, HTMLCanvasElement>();

export function leafStamp(color: string): HTMLCanvasElement {
  const stamp = stamps.get(color) ?? newStamp(color);
  stamps.set(color, stamp);
  return stamp;
}

function leafShape(): Path2D {
  return new Path2D(LEAF_OUTLINE);
}

function newStamp(color: string): HTMLCanvasElement {
  const stamp = newCanvas({ height: 48, width: 72 });
  const context = canvasContext(stamp);
  context.setTransform(4, 0, 0, 4, 4, 24);
  context.fillStyle = color;
  context.fill(leafShape());
  return stamp;
}
