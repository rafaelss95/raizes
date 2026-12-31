import type { Person } from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';

export function openSearch(
  { searchHint, searchNames }: Person,
  isPrivate: TextCheck,
): Partial<Person> {
  return {
    ...(searchHint != null && !isPrivate(searchHint) && { searchHint }),
    ...(searchNames != null && { searchNames }),
  };
}
