import type { PrintPlace, PrintShape } from '#source/client/scenes/print-tree/print-types';
import { brandDrawing } from '#source/client/design-system/brand-drawing';

const WORDMARK_MIDDLE = 1466;

export function brandTreeShapes(place: PrintPlace, colors: BrandColors): ReadonlyArray<PrintShape> {
  return [
    { fill: colors.trunk, path: brandDrawing.trunk.join(''), place },
    { fill: colors.foliage, path: brandDrawing.foliage.join(''), place },
  ];
}

export function wordmarkShape({ scale, x, y }: PrintPlace, fill: string): PrintShape {
  const place = { scale, x: x - WORDMARK_MIDDLE * scale, y };
  return { fill, path: brandDrawing.wordmark, place };
}

type BrandColors = { foliage: string; trunk: string };
