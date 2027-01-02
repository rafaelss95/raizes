import type { Sentences } from '#source/client/stories/person-sentences';
import type { StoryFact } from '#source/client/stories/story-facts';
import type { StoryVoice } from '#source/client/stories/story-voice';
import { isGuest, personOf } from '#source/client/family/family-store';
import { LifeFact, Proof, RelationshipKind } from '#source/client/family/family-types';
import { firmLevel, LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { marriagesOutsideTree } from '#source/client/family/marriages';
import { byGender, childIds, partnerIds } from '#source/client/family/relatives';
import { adverbOf, asideOf, whereText } from '#source/client/stories/life-sentences';
import { ageAt, factOf, occupationsOf } from '#source/client/stories/story-facts';
import { fullName, shortName, shortNames, subjectOf } from '#source/client/stories/story-names';
import { nextOf } from '#source/client/stories/story-voice';
import { listedText } from '#source/client/texts/joined-text';
import { marriagePhrases, settledText } from '#source/client/texts/marriage-texts';
import { storiesTexts, whenText } from '#source/client/texts/stories-texts';
import {
  otherMarriagesText,
  otherMarriageText,
  unionsText,
} from '#source/client/texts/told-marriage-texts';

const YEAR_LENGTH = 4;
const childLevels = [
  LinkLevel.DOCUMENT,
  null,
  LinkLevel.VERY_PROBABLE,
  LinkLevel.PROBABLE,
  LinkLevel.FAMILY,
];

export function childrenSentences(
  parentId: string,
  partnerId: string,
  isPartnerNew: boolean,
  voice: StoryVoice,
): Sentences {
  const children = childrenOf(parentId, partnerId);
  const partner = isPartnerNew ? fullName(partnerId) : null;
  const [onlyChild] = children;
  if (children.length <= 1) {
    const parent = byGender(parentId, storiesTexts.foundingParent);
    return partner == null || onlyChild == null
      ? []
      : [
          nextOf(
            voice,
            storiesTexts.pair({
              childName: shortName(onlyChild),
              level: firmLevel(onlyChild),
              parent,
              partner,
            }),
          ),
        ];
  }
  const groups = childLevels.flatMap((level) => {
    const ids = children.filter((id) => parentageLevel(id) === level);
    return ids.length === 0 ? [] : [{ ids, level }];
  });
  return groups.map(({ ids, level }, index) =>
    index === 0
      ? nextOf(
          voice,
          storiesTexts.children({
            count: ids.length,
            isWhole: groups.length === 1 && (level ?? LinkLevel.DOCUMENT) === LinkLevel.DOCUMENT,
            level: level ?? LinkLevel.DOCUMENT,
            names: shortNames(ids),
            partner,
          }),
        )
      : storiesTexts.also(level, shortNames(ids)),
  );
}

export function laterMarriageSentences(id: string, voice: StoryVoice): Sentences {
  const fact = factOf(id, LifeFact.LATER_MARRIAGE);
  return fact == null
    ? []
    : [storiesTexts.laterMarriage(shortName(id), whereText(fact, voice), whenText(fact.moment))];
}

export function otherMarriageSentences(id: string): Sentences {
  const told = marriagesOutsideTree(personOf(id)).map(({ date = '', kind, name, proof }) => ({
    isUnion: kind === RelationshipKind.COMPANION,
    text: otherMarriageText(name, whenText(date), proof === Proof.PROBABLE),
  }));
  const textsOf = (isWanted: boolean): ReadonlyArray<string> =>
    told.flatMap(({ isUnion, text }) => (isUnion === isWanted ? [text] : []));
  const [marriages, unions] = [textsOf(false), textsOf(true)];
  return [
    marriages.length === 0 ? [] : otherMarriagesText(shortName(id), marriages),
    unions.length === 0 ? [] : unionsText(shortName(id), unions),
  ].flat();
}

export function coupleMarriage(id: string, partnerId: string): CoupleMarriage | null {
  const own = personOf(id).marriage;
  const ofPartner = personOf(partnerId).marriage;
  const isOnlyPartner = ofPartner == null && partnerIds(id).length === 1;
  const isShared = own == null || own === ofPartner || isOnlyPartner;
  const date = own ?? ofPartner;
  const fact = factOf(own == null ? partnerId : id, LifeFact.MARRIAGE);
  return isClosedToGuest([id, partnerId]) || date == null || !isShared || fact == null
    ? null
    : { date, fact, id, partnerId, year: exactYear(fact) };
}

export function marriageSentence(
  { date, fact, id, partnerId, year }: CoupleMarriage,
  voice: StoryVoice,
  isFirstInCountry = false,
): string {
  const partnerPronoun = subjectOf(partnerId);
  const subject = subjectOf(id);
  const details = {
    adverb: adverbOf(fact),
    age: ageAt(id, date),
    aside: asideOf(fact),
    occupation: occupationIn(id, year),
    partner: fullName(partnerId),
    partnerAge: ageAt(partnerId, date),
    partnerSubject: partnerPronoun === subject ? shortName(partnerId) : partnerPronoun,
    subject,
    when: whenText(fact.moment),
    where: whereText(fact, voice),
  };
  const isSettled = isFirstInCountry && isArrived(id, fact) && !storiesTexts.isLoose(fact.moment);
  return isSettled ? settledText(details) : nextOf(voice, marriagePhrases(details));
}

function childrenOf(parentId: string, partnerId: string): ReadonlyArray<string> {
  const ofPartner = new Set(childIds(partnerId));
  return childIds(parentId).filter(
    (id) => ofPartner.has(id) && personOf(id).isPlaceholder !== true,
  );
}

function exactYear({ moment }: StoryFact): string {
  return storiesTexts.isLoose(moment) ? '' : moment.slice(-YEAR_LENGTH);
}

function isArrived(id: string, { country, moment, trust }: StoryFact): boolean {
  const { country: birthCountry = '' } = factOf(id, LifeFact.BIRTH) ?? {};
  const isKnown = trust === LinkLevel.DOCUMENT && moment.length > 0;
  const isAbroad = birthCountry.length > 0 && birthCountry !== country;
  return isKnown && isAbroad && country === storiesTexts.homeCountry;
}

function isClosedToGuest(couple: ReadonlyArray<string>): boolean {
  return isGuest() && couple.some((id) => personOf(id).isDeceased !== true);
}

function occupationIn(id: string, year: string): string {
  const names = occupationsOf(personOf(id)).flatMap((occupation) =>
    occupation.year === year ? [occupation.name] : [],
  );
  return listedText(names);
}

export type CoupleMarriage = {
  date: string;
  fact: StoryFact;
  id: string;
  partnerId: string;
  year: string;
};
