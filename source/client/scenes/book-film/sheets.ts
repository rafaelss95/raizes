import type { ScreenSize } from '#source/client/scenes/camera/camera';
import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { canvasContext, newCanvas } from '#source/client/scenes/camera/canvas-frame';

const GRAIN_SIDE = 160;

export function addGrain({ canvas, context }: Sheet, strength: number): void {
  const tile = blankSheet({ height: GRAIN_SIDE, width: GRAIN_SIDE });
  const grain = tile.context.createImageData(GRAIN_SIDE, GRAIN_SIDE);
  for (let index = 0; index < GRAIN_SIDE * GRAIN_SIDE; index += 1) {
    const tone = seededNoise('tone', index) < 0.5 ? 0 : 255;
    const alpha = seededNoise('grain', index) * strength * 255;
    grain.data.set([tone, tone * 0.92, tone * 0.8, alpha], index * 4);
  }
  tile.context.putImageData(grain, 0, 0);
  context.save();
  Object.assign(context, {
    fillStyle: context.createPattern(tile.canvas, 'repeat') ?? 'transparent',
    globalCompositeOperation: 'source-atop',
  });
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();
}

export function blankSheet(size: ScreenSize, scale = 1): Sheet {
  const canvas = newCanvas({
    height: Math.max(1, Math.round(size.height * scale)),
    width: Math.max(1, Math.round(size.width * scale)),
  });
  const context = canvasContext(canvas);
  context.scale(scale, scale);
  return { canvas, context };
}

export function clearSheet({ canvas, context }: Sheet): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  Object.assign(context, { globalAlpha: 1, globalCompositeOperation: 'source-over' });
  context.clearRect(0, 0, canvas.width, canvas.height);
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function spreadColors(
  gradient: CanvasGradient,
  colors: ReadonlyArray<string>,
): CanvasGradient {
  for (const [index, color] of colors.entries()) {
    gradient.addColorStop(index / (colors.length - 1), color);
  }
  return gradient;
}

export function traceBox({ context }: CanvasBrush, area: Area, radius: number): void {
  const { height, width, x, y } = area;
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function writeMasked(
  target: Sheet,
  picture: CanvasImageSource,
  mask: CanvasImageSource,
): void {
  const { canvas, context } = target;
  clearSheet(target);
  context.drawImage(picture, 0, 0);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(mask, 0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'source-over';
}

export type Area = { height: number; width: number; x: number; y: number };

export type Sheet = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D };
