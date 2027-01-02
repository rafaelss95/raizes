import type { LevelChange } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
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
  const updatesBySubject = groupedBy(
    updates.filter(({ id }) => id.startsWith(TREE_CHANGE_UPDATE_PREFIX)),
    ({ subject }) => subject?.id,
  );
  const madeInPage = levelChangesBetween(before, writtenLevels(touched), '').flatMap((change) => {
    const update = updatesBySubject.get(change.childId)?.at(0);
    return update == null ? [] : [{ ...change, createdAt: update.createdAt }];
  });
  return [levelChanges, madeInPage].flat();
}
