import type { WeakLevel } from '#source/client/family/link-level';
import { LinkLevel } from '#source/client/family/link-level';

export const fanDashes = {
  [LinkLevel.PROBABLE]: '6 6',
  [LinkLevel.VERY_PROBABLE]: '16 6',
} satisfies Record<WeakLevel, string>;
export const limbGaps = {
  [LinkLevel.PROBABLE]: '5 8',
  [LinkLevel.VERY_PROBABLE]: '4 20',
} satisfies Record<WeakLevel, string>;
export const lineDashes = {
  [LinkLevel.PROBABLE]: '7 7',
  [LinkLevel.VERY_PROBABLE]: '18 7',
} satisfies Record<WeakLevel, string>;
