import type { Family } from '#source/client/family/family-types';
import { isLevelRecordCurrent } from '#source/family-file/level-record';
import { storedFamilyOrNull } from '#source/family-file/stored-family';

export function levelProblems(text: string, family: Family): ReadonlyArray<string> {
  const stored = storedFamilyOrNull(text);
  return stored == null || isLevelRecordCurrent(stored, family)
    ? []
    : ['The family data has a link whose level is not recorded. Run `pnpm run record:levels`'];
}
