import type { PrintPlace, PrintShape } from '#source/client/scenes/print-tree/print-types';

const WORDMARK_MIDDLE = 1466;

export function brandTreeShapes(place: PrintPlace, colors: BrandColors): ReadonlyArray<PrintShape> {
  return [
    { fill: colors.trunk, path: brandPath('#brand-tree .trunk path'), place },
    { fill: colors.foliage, path: brandPath('#brand-tree .foliage path'), place },
  ];
}

export function wordmarkShape({ scale, x, y }: PrintPlace, fill: string): PrintShape {
  const place = { scale, x: x - WORDMARK_MIDDLE * scale, y };
  return { fill, path: brandPath('.header-logo > path'), place };
}

function brandPath(selector: string): string {
  return [...document.querySelectorAll(selector)]
    .map((path) => path.getAttribute('d') ?? '')
    .join('');
}

type BrandColors = { foliage: string; trunk: string };
