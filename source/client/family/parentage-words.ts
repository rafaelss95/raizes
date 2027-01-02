import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import { parentLevel } from '#source/client/family/link-level';
import { parentSide } from '#source/client/family/link-words';
import { parentIds } from '#source/client/family/relatives';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function parentageWords({ id }: Person, level: LinkLevel): ReadonlyArray<LevelWords> {
  const parents = parentIds(id).map((parentId) => ({
    own: parentLevel(parentId, id) ?? level,
    side: parentSide(id, parentId),
  }));
  return new Set(parents.map(({ own }) => own)).size <= 1
    ? [{ level, words: confidenceTexts.levels[level] }]
    : parents.map(({ own, side }) => ({
        level: own,
        words: confidenceTexts.parentLevel(side, confidenceTexts.levels[own]),
      }));
}

type LevelWords = { level: LinkLevel; words: string };
