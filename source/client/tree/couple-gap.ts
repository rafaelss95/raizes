import type { PlacedPerson } from '#source/client/tree/canopy-types';
import { UnionKind, unionKind } from '#source/client/family/union-kind';
import { isLinesView, isMiniLevel, itemGaps } from '#source/client/tree/canopy-measures';

const ROUNDING_IN_PIXELS = 1;

export function areSideBySide(first: PlacedPerson, second: PlacedPerson): boolean {
  const gap = Math.abs(first.x - second.x) - (first.width + second.width) / 2;
  const widestGap = coupleGap(first.id, second.id, first.level) + ROUNDING_IN_PIXELS;
  return first.y === second.y && gap <= widestGap;
}

export function coupleGap(firstId: string, secondId: string, level: number): number {
  if (isLinesView()) {
    return isMiniLevel(level) ? itemGaps.miniCouple : itemGaps.linesCouple;
  }
  switch (unionKind(firstId, secondId)) {
    case UnionKind.MARRIED:
      return itemGaps.couple;
    case UnionKind.SEPARATED:
      return itemGaps.separatedCouple;
    case UnionKind.UNMARRIED:
      return itemGaps.couple;
  }
}
