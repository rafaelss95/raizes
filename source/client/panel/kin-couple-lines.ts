import type { CommonAncestry } from '#source/client/family/kin-couples';
import { bloodRelation } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import { commonAncestry, isWeakAncestry } from '#source/client/family/kin-couples';
import { firstName } from '#source/client/family/names';
import { byGender, coupleIds, isFemale } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { chipsHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { descendantWords } from '#source/client/texts/generation-words';
import { listedText } from '#source/client/texts/joined-text';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';

export function kinCoupleLines(id: string): ReadonlyArray<string> {
  return coupleIds(id).flatMap((partnerId) => {
    const ancestry = commonAncestry(id, partnerId);
    if (ancestry == null) {
      return [];
    }
    const words = coupleWords(id, partnerId, ancestry);
    return [
      detailLineHtml(
        kinCoupleTexts.label,
        `<div>${escapedHtml(words)}</div>${chipsHtml(ancestry.ancestorIds)}`,
      ),
    ];
  });
}

export function kinCoupleSentence(id: string, partnerId: string): string | null {
  const ancestry = coupleIds(id).includes(partnerId) ? commonAncestry(id, partnerId) : null;
  if (ancestry == null) {
    return null;
  }
  const ancestors = listedText(ancestry.ancestorIds.map((each) => personOf(each).name));
  return `${coupleWords(id, partnerId, ancestry)} ${ancestors}`;
}

function coupleWords(id: string, partnerId: string, ancestry: CommonAncestry): string {
  const ids = [id, partnerId];
  return kinCoupleTexts.sentence({
    descent: descentText(id, partnerId, ancestry),
    isPast: ids.some((each) => personOf(each).isDeceased === true),
    isProbable: isWeakAncestry(ids, ancestry),
    kinship: kinshipText(id, partnerId, ancestry),
    names: listedText(ids.map((each) => firstName(each))),
  });
}

function descentText(
  id: string,
  partnerId: string,
  { firstDepth, secondDepth }: CommonAncestry,
): string {
  const isPast = [id, partnerId].some((each) => personOf(each).isDeceased === true);
  return firstDepth === secondDepth
    ? kinCoupleTexts.both(isPast, descendantWords(firstDepth).plural)
    : kinCoupleTexts.each(
        [firstName(id), byGender(id, descendantWords(firstDepth))],
        [firstName(partnerId), byGender(partnerId, descendantWords(secondDepth))],
      );
}

function kinshipText(
  id: string,
  partnerId: string,
  { degree, firstDepth, secondDepth }: CommonAncestry,
): string {
  const own = bloodRelation(partnerId, id)?.kinship;
  const other = bloodRelation(id, partnerId)?.kinship;
  return Math.min(firstDepth, secondDepth) > 1 || own == null || other == null
    ? kinCoupleTexts.cousins(isFemale(id) && isFemale(partnerId), degree)
    : kinCoupleTexts.relatives(own, other);
}
