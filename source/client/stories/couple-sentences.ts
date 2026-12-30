import type { SaidPlaces } from '#source/client/stories/life-sentences';
import type { Sentences } from '#source/client/stories/person-sentences';
import { isGuest, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firmLevel, LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { byGender, childIds, partnerIds } from '#source/client/family/relatives';
import { adverbOf, whereText } from '#source/client/stories/life-sentences';
import { ageAt, factOf } from '#source/client/stories/story-facts';
import { fullName, shortName, shortNames } from '#source/client/stories/story-names';
import { storiesTexts, whenText } from '#source/client/texts/stories-texts';

const childLevels = [
  LinkLevel.DOCUMENT,
  null,
  LinkLevel.PROBABLE,
  LinkLevel.BOOK,
  LinkLevel.FAMILY,
];

export function childrenSentences(
  parentId: string,
  partnerId: string,
  isPartnerNew: boolean,
): Sentences {
  const children = childrenOf(parentId, partnerId);
  const partner = isPartnerNew ? fullName(partnerId) : null;
  const [onlyChild] = children;
  if (children.length <= 1) {
    const parent = byGender(parentId, storiesTexts.foundingParent);
    return partner == null || onlyChild == null
      ? []
      : [storiesTexts.pair(parent, shortName(onlyChild), partner, firmLevel(onlyChild))];
  }
  const groups = childLevels.flatMap((level) => {
    const ids = children.filter((id) => parentageLevel(id) === level);
    return ids.length === 0 ? [] : [{ ids, level }];
  });
  return groups.map(({ ids, level }, index) =>
    index === 0
      ? storiesTexts.children({
          count: ids.length,
          level: level ?? LinkLevel.DOCUMENT,
          names: shortNames(ids),
          partner,
        })
      : storiesTexts.also(level, shortNames(ids)),
  );
}

export function laterMarriageSentences(id: string, said: SaidPlaces): Sentences {
  const fact = factOf(id, LifeFact.LATER_MARRIAGE);
  return fact == null
    ? []
    : [storiesTexts.laterMarriage(shortName(id), whereText(fact, said), whenText(fact.moment))];
}

export function marriageSentence(id: string, partnerId: string, said: SaidPlaces): string | null {
  const own = personOf(id).marriage;
  const ofPartner = personOf(partnerId).marriage;
  const isOnlyPartner = ofPartner == null && partnerIds(id).length === 1;
  const isShared = own == null || own === ofPartner || isOnlyPartner;
  const marriage = own ?? ofPartner;
  const fact = factOf(own == null ? partnerId : id, LifeFact.MARRIAGE);
  return isClosedToGuest([id, partnerId]) || marriage == null || !isShared || fact == null
    ? null
    : storiesTexts.married({
        adverb: adverbOf(fact),
        age: ageAt(id, marriage),
        partner: fullName(partnerId),
        partnerAge: ageAt(partnerId, marriage),
        when: whenText(fact.moment),
        where: whereText(fact, said),
      });
}

function childrenOf(parentId: string, partnerId: string): ReadonlyArray<string> {
  const ofPartner = new Set(childIds(partnerId));
  return childIds(parentId).filter(
    (id) => ofPartner.has(id) && personOf(id).isPlaceholder !== true,
  );
}

function isClosedToGuest(couple: ReadonlyArray<string>): boolean {
  return isGuest() && couple.some((id) => personOf(id).isDeceased !== true);
}
