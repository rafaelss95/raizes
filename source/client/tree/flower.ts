import type { FlowerPlace } from '#source/client/tree/flower-shape';
import { PETAL_PATH, petalAngles } from '#source/client/design-system/tree/flower-petals';
import { inRem } from '#source/client/page/text-scale';

export function flowerHtml({ moment, size, x, y }: FlowerPlace): string {
  const place = `--moment:${moment}ms;--size:${inRem(size)};--position-x:${x};--position-y:${y}`;
  return `<i class="flower" style="${place}" aria-hidden="true">${drawingHtml()}</i>`;
}

export function inlineFlowerHtml({ moment, size }: InlineFlower): string {
  return `<i class="flower inline" style="--moment:${moment}ms;--size:${inRem(size)}" aria-hidden="true">${drawingHtml()}</i>`;
}

function drawingHtml(): string {
  const petals = petalAngles
    .map((angle) => `<path class="flower-petal" transform="rotate(${angle})" d="${PETAL_PATH}"/>`)
    .join('');
  return `<svg class="flower-drawing" viewBox="-8 -8 16 16">${petals}<circle class="flower-center" r="1.900"/></svg>`;
}

type InlineFlower = { moment: number; size: number };
