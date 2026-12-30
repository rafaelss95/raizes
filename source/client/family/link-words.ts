import { personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { isWeakLink, isWeakLinkBetween, parentageLevel } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function parentSide(id: string, parentId: string): FamilySide {
  return personOf(id).mother === parentId ? FamilySide.MOTHER : FamilySide.FATHER;
}

export function weakLinkWords(id: string): string | null {
  const level = parentageLevel(id);
  if (level == null || !isWeakLink(id)) {
    return null;
  }
  const words = confidenceTexts.levels[level];
  const parents = parentIds(id);
  const [firstWeak, ...others] = parents.filter((parentId) => isWeakLinkBetween(parentId, id));
  return firstWeak == null || others.length + 1 === parents.length
    ? confidenceTexts.parentage(words)
    : confidenceTexts.parentageOf(parentSide(id, firstWeak), words);
}
