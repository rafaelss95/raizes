import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';

const PIXELS_IN_REM = 16;
const state = { scale: 1 };

export function inRem(pixels: number): string {
  return `${pixels / PIXELS_IN_REM}rem`;
}

export function measureTextScale(): void {
  const { fontSize } = getComputedStyle(document.documentElement);
  state.scale = (numberOrNull(fontSize.replace('px', '')) ?? PIXELS_IN_REM) / PIXELS_IN_REM;
}

export function textScale(): number {
  return state.scale;
}
