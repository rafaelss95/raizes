import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';
import { canvasContext, newCanvas } from '#source/client/scenes/camera/canvas-frame';

const FAINTEST_GLOW = 0.004;
const SPRITE_PIXELS = 128;
const colorStops = [
  { color: 'rgba(255,222,166,1)', position: 0 },
  { color: 'rgba(255,180,92,.6)', position: 0.18 },
  { color: 'rgba(255,150,70,.15)', position: 0.5 },
  { color: 'rgba(255,150,70,0)', position: 1 },
] as const;
let sprite: HTMLCanvasElement | null = null;

export function drawGlow({ context }: CanvasBrush, { size, strength = 1, x, y }: Glow): void {
  if (strength <= FAINTEST_GLOW) {
    return;
  }
  Object.assign(context, { globalAlpha: Math.min(1, strength) });
  context.drawImage(glowImage(), x - size / 2, y - size / 2, size, size);
}

export function glowImage(): HTMLCanvasElement {
  sprite ??= newGlow();
  return sprite;
}

function newGlow(): HTMLCanvasElement {
  const canvas = newCanvas({ height: SPRITE_PIXELS, width: SPRITE_PIXELS });
  const context = canvasContext(canvas);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const { color, position } of colorStops) {
    gradient.addColorStop(position, color);
  }
  context.fillStyle = gradient;
  context.fillRect(0, 0, SPRITE_PIXELS, SPRITE_PIXELS);
  return canvas;
}

export type Glow = { size: number; strength?: number; x: number; y: number };
