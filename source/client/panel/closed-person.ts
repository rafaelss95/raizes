import type { Person } from '#source/client/family/family-types';
import { isGuest } from '#source/client/family/family-store';

export function isClosedToGuest({ isDeceased }: Person): boolean {
  return isGuest() && isDeceased !== true;
}
