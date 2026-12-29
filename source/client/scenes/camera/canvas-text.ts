import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';

const LABEL_OUTLINE_COLOR = 'rgba(14,26,22,.86)';
const SANS_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const SERIF_FONT = '"Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif", Georgia, serif';
export const LABEL_COLOR = '#f6eedd';

export function boldSerifFont(size: number): string {
  return `600 ${serifFont(size)}`;
}

export function outlinedText(
  { context }: CanvasBrush,
  { color = LABEL_COLOR, font, text, x, y }: Label,
): void {
  Object.assign(context, { font, lineWidth: 4, strokeStyle: LABEL_OUTLINE_COLOR });
  context.strokeText(text, x, y);
  Object.assign(context, { fillStyle: color });
  context.fillText(text, x, y);
}

export function sansFont(size: number): string {
  return `${String(size)}px ${SANS_FONT}`;
}

export function serifFont(size: number): string {
  return `${String(size)}px ${SERIF_FONT}`;
}

export type Label = { color?: string; font: string; text: string; x: number; y: number };
