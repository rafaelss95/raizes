import type { Family, LevelChange } from '#source/client/family/family-types';
import type { KnownLevels } from '#source/client/family/level-moves';
import type { StoredFamily } from '#source/family-file/stored-family';
import { levelChangesBetween, writtenLevels } from '#source/client/family/level-moves';
import { computedFamily } from '#source/family-file/computed-family';
import { storedFamilyOrNull } from '#source/family-file/stored-family';

export function isLevelRecordCurrent(stored: StoredFamily, { people }: Family): boolean {
  return orderedText(stored.knownLevels ?? {}) === orderedText(writtenLevels(people));
}

export function levelRecord(text: string, createdAt: string): LevelRecord | null {
  const stored = storedFamilyOrNull(text);
  if (stored == null) {
    return null;
  }
  const { knownLevels: before = {}, levelChanges = [] } = stored;
  const knownLevels = writtenLevels(computedFamily(stored).people);
  const added = levelChangesBetween(before, knownLevels, createdAt);
  return { knownLevels, levelChanges: [levelChanges, added].flat() };
}

function orderedText(levels: KnownLevels): string {
  const children = Object.entries(levels).map(([childId, parents]) =>
    Object.entries(parents)
      .map(([parentId, level]) => [childId, parentId, level].join(' '))
      .toSorted()
      .join('\n'),
  );
  return children.toSorted().join('\n');
}

type LevelRecord = { knownLevels: KnownLevels; levelChanges: ReadonlyArray<LevelChange> };
