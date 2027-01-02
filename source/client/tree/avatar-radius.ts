import type { PlacedPerson, Vacancy } from '#source/client/tree/canopy-types';
import { isMiniLevel } from '#source/client/tree/canopy-measures';
import { ItemKind, PersonRole } from '#source/client/tree/canopy-types';

export function radiusOf(avatar: Avatar): number {
  if (isMiniLevel(avatar.level)) {
    return 19;
  }
  const isRoot = avatar.kind === ItemKind.PERSON && avatar.role === PersonRole.ROOT;
  return isRoot ? 31 : 28;
}

export type Avatar = PlacedPerson | Vacancy;
