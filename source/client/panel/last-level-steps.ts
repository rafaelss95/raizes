import type { ScaleLevel } from '#source/client/family/family-types';
import type { LevelStep } from '#source/client/family/level-moves';
import { levelSteps, scaleLevelOf } from '#source/client/family/level-moves';
import { parentLevel } from '#source/client/family/link-level';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';

export function lastSteps(id: string): ReadonlyArray<LevelStep> {
  const ordered = shownLevelChanges()
    .filter(({ childId }) => childId === id)
    .toSorted((one, other) => one.createdAt.localeCompare(other.createdAt));
  const lastByParent = new Map(ordered.map((change) => [change.parentId, change]));
  return levelSteps(
    [...lastByParent.values()].filter(({ after, parentId }) => holds(parentId, id, after)),
  );
}

function holds(parentId: string, childId: string, level: ScaleLevel): boolean {
  const now = parentLevel(parentId, childId);
  return now != null && scaleLevelOf(now) === level;
}
