import type { PathLink } from '#source/client/family/proven-path';
import { personOf } from '#source/client/family/family-store';
import { linkDoubt } from '#source/client/family/link-doubt';
import { LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { byGender } from '#source/client/family/relatives';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function weakLinkWords({ childId, parentId }: PathLink): WeakLinkWords {
  const level = parentageLevel(childId) ?? LinkLevel.PROBABLE;
  const child = personOf(childId);
  return {
    note: confidenceTexts.weakLink(confidenceTexts.levels[level], linkDoubt(child)?.reason ?? null),
    text: confidenceTexts.linkBetween(
      child.name,
      byGender(childId, confidenceTexts.childOf),
      personOf(parentId).name,
    ),
  };
}

type WeakLinkWords = { note: string; text: string };
