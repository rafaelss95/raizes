import type { PrintShape } from '#source/client/scenes/print-tree/print-types';
import { lettersPath } from '#source/client/scenes/print-tree/letter-outlines';

export function shapePath({ letters = [], path = '' }: PrintShape): string {
  return `${path}${lettersPath(letters)}`;
}
