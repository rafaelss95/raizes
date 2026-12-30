import { isWeakLink, parentageLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function weakLinkWords(id: string): string | null {
  const level = parentageLevel(id);
  return level == null || !isWeakLink(id)
    ? null
    : confidenceTexts.parentage(confidenceTexts.levels[level]);
}
