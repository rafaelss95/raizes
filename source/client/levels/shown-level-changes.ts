import type { LevelChange } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';
import { levelChangesBetween, writtenLevels } from '#source/client/family/level-moves';
import { TREE_CHANGE_UPDATE_PREFIX } from '#source/client/tree-changes/changed-family';
import { builtFamily } from '#source/client/tree-changes/changes-store';

export function shownLevelChanges(): ReadonlyArray<LevelChange> {
  const { levelChanges = [], people, updates = [] } = family();
  const builtPeople = builtFamily().people;
  const untouched = new Set(builtPeople);
  const touched = people.filter((person) => !untouched.has(person));
  const touchedIds = new Set(touched.map(({ id }) => id));
  const before = writtenLevels(builtPeople.filter(({ id }) => touchedIds.has(id)));
  const madeInPage = levelChangesBetween(before, writtenLevels(touched), '').flatMap((change) => {
    const update = updates.find(
      ({ id, subject }) =>
        id.startsWith(TREE_CHANGE_UPDATE_PREFIX) && subject?.id === change.childId,
    );
    return update == null ? [] : [{ ...change, createdAt: update.createdAt }];
  });
  return [levelChanges, madeInPage].flat();
}
