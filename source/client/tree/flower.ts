import { isBirthdayToday } from '#source/client/family/birthday-today';
import { inRem } from '#source/client/page/text-scale';

const PETAL_MILLISECONDS = 90;
const BLOOM_START_MILLISECONDS = 260;
const PETAL_PATH =
  'M0 .6C-3.600 -1 -4.200 -5.600 -1.900 -7.100C-.9 -7.700 -.5 -6.900 0 -6.900C.5 -6.900 .9 -7.700 1.900 -7.100C4.200 -5.600 3.600 -1 0 .6Z';
const petalAngles = [0, 72, 144, 216, 288];
const bloomFlowers = [
  { size: 19, x: '0%', y: inRem(9) },
  { size: 14, x: '11%', y: inRem(-1) },
  { size: 10, x: '24%', y: inRem(-5) },
  { size: 17, x: '100%', y: inRem(7) },
  { size: 15, x: '88%', y: inRem(-2) },
  { size: 10, x: '75%', y: inRem(-6) },
  { size: 11, x: '-4%', y: inRem(31) },
  { size: 12, x: '104%', y: inRem(29) },
];

export function bloomHtml(id: string): string {
  const flowers = bloomFlowers.map((flower, index) =>
    flowerHtml({ ...flower, moment: BLOOM_START_MILLISECONDS + index * PETAL_MILLISECONDS }),
  );
  return isBirthdayToday(id) ? `<span class="bloom">${flowers.join('')}</span>` : '';
}

export function flowerHtml({ moment, size, x, y }: Flower): string {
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

export type Flower = { moment: number; size: number; x: string; y: string };

type InlineFlower = { moment: number; size: number };
