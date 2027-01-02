import type { Sentences } from '#source/client/stories/person-sentences';
import type { Line } from '#source/client/stories/story-lines';
import type { StoryVoice } from '#source/client/stories/story-voice';
import { branchName } from '#source/client/family/branches';
import { personOf } from '#source/client/family/family-store';
import { isWeakSibling } from '#source/client/family/link-level';
import { byGender, siblingsWithoutParents } from '#source/client/family/relatives';
import {
  childrenSentences,
  coupleMarriage,
  laterMarriageSentences,
  marriageSentence,
  otherMarriageSentences,
} from '#source/client/stories/couple-sentences';
import { deathSentence, deathSentences } from '#source/client/stories/life-sentences';
import { introduction, livesOf, partnerSentences } from '#source/client/stories/person-sentences';
import { countriesOf } from '#source/client/stories/story-facts';
import { hasOwnLine, otherParent, partnerInBranch } from '#source/client/stories/story-lines';
import { fullName, fullNames, shortName } from '#source/client/stories/story-names';
import { nextOf } from '#source/client/stories/story-voice';
import { storiesTexts, tidyText } from '#source/client/texts/stories-texts';

export function lineParagraphs(
  line: Line,
  branchId: string,
  voice: StoryVoice,
): ReadonlyArray<string> {
  voice.places.clear();
  const [opening = [], ...others] = line.people.map((id, index) => {
    const generation = { id, index, line, partnerId: partnerOf(line, index), voice };
    return [
      index === 0 ? firstSentences(generation) : nextSentences(generation),
      index === line.people.length - 1 ? endSentences(generation, branchId) : [],
    ].flat();
  });
  const [second = [], ...rest] = others;
  const paragraphs =
    opening.length === 1 ? [[opening, second].flat(), ...rest] : [opening, second, ...rest];
  return paragraphs.flatMap((sentences) =>
    sentences.length === 0 ? [] : [tidyText(sentences.join(' '))],
  );
}

function endSentences({ id, line, partnerId, voice }: Generation, branchId: string): Sentences {
  if (line.partnerId != null) {
    return [nextOf(voice, storiesTexts.joinsLine(fullName(line.partnerId)))];
  }
  const siblings = siblingsWithoutParents(id);
  const partner = partnerInBranch(id);
  return [
    siblingsSentences(id, siblings),
    partner == null || partnerId == null
      ? []
      : [
          storiesTexts.joinsBranch(
            branchName(branchId),
            partner.branchName,
            fullName(partner.partnerId),
          ),
        ],
  ].flat();
}

function firstSentences(generation: Generation): Sentences {
  const { id, partnerId, voice } = generation;
  const isPartnerHere = isToldHere(generation);
  const isAlone = generation.line.people.length === 1;
  const couplePartner = isAlone ? null : partnerId;
  const here = [id, isPartnerHere ? (partnerId ?? []) : []].flat();
  const names = [id, couplePartner ?? []].flat();
  const marriage = partnerId == null ? null : coupleMarriage(id, partnerId);
  return [
    nextOf(voice, storiesTexts.begins(fullNames(names), names.length)),
    livesOf(here, voice),
    marriage == null ? [] : marriageSentence(marriage, voice),
    ownLineSentences(couplePartner, voice),
    partnerId == null ? [] : childrenSentences(id, partnerId, isAlone, voice),
    here.flatMap((each) => otherMarriageSentences(each)),
    laterMarriageSentences(id, voice),
    deathSentences(here, voice),
  ].flat();
}

function isFirstInCountry({ index, line: { people } }: Generation): boolean {
  const countriesAt = (position: number): ReadonlyArray<string> => {
    const each = people[position];
    return each == null ? [] : countriesOf(personOf(each));
  };
  const parentCountries = countriesAt(index - 1);
  const older = people.slice(0, index).flatMap((_id, position) => countriesAt(position));
  return (
    parentCountries.length > 0 &&
    !older.includes(storiesTexts.homeCountry) &&
    countriesAt(index).includes(storiesTexts.homeCountry)
  );
}

function isToldHere({ id, line, partnerId }: Generation): boolean {
  return partnerId != null && !hasOwnLine(partnerId) && line.people.at(-1) !== id;
}

function nextSentences(generation: Generation): Sentences {
  const { id, partnerId, voice } = generation;
  const isPartnerHere = isToldHere(generation);
  const isFirst = isFirstInCountry(generation);
  const marriage = partnerId == null ? null : coupleMarriage(id, partnerId);
  const context = { isFirstInCountry: isFirst, marriageYear: marriage?.year ?? '' };
  const startSentences = introduction(id, voice, context);
  if (partnerId == null) {
    const later = [otherMarriageSentences(id), laterMarriageSentences(id, voice)].flat();
    const name = later.length === 0 ? '' : undefined;
    return [startSentences, later, deathSentence(id, voice, name) ?? []].flat();
  }
  const family =
    marriage == null
      ? [childrenSentences(id, partnerId, true, voice), partnerLife(generation)].flat()
      : [
          marriageSentence(marriage, voice, isFirst),
          partnerLife(generation),
          childrenSentences(id, partnerId, false, voice),
        ].flat();
  return [
    startSentences,
    family,
    otherMarriageSentences(id),
    laterMarriageSentences(id, voice),
    deathSentences([id, isPartnerHere ? partnerId : []].flat(), voice),
  ].flat();
}

function ownLineSentences(partnerId: string | null, voice: StoryVoice): Sentences {
  return partnerId == null || !hasOwnLine(partnerId)
    ? []
    : [nextOf(voice, storiesTexts.ownPart(shortName(partnerId)))];
}

function partnerLife(generation: Generation): Sentences {
  const { id, line, partnerId, voice } = generation;
  if (partnerId == null || line.people.at(-1) === id) {
    return [];
  }
  return isToldHere(generation)
    ? [partnerSentences(partnerId, voice), otherMarriageSentences(partnerId)].flat()
    : ownLineSentences(partnerId, voice);
}

function siblingsSentences(id: string, siblings: ReadonlyArray<string>): Sentences {
  const weak = siblings.filter((sibling) => isWeakSibling(id, sibling));
  const firm = siblings.filter((sibling) => !weak.includes(sibling));
  return [
    firm.length === 0
      ? []
      : [storiesTexts.siblings(shortName(id), siblingsWord(firm), fullNames(firm))],
    weak.length === 0
      ? []
      : [storiesTexts.probableSiblings(shortName(id), siblingsWord(weak), fullNames(weak))],
  ].flat();
}

function siblingsWord(siblings: ReadonlyArray<string>): string {
  const [onlySibling = ''] = siblings;
  return siblings.length === 1
    ? byGender(onlySibling, storiesTexts.siblingWords)
    : storiesTexts.siblingsWord;
}

function partnerOf({ partnerId, people }: Line, index: number): string | null {
  const id = people[index] ?? '';
  const childId = people[index + 1];
  if (childId != null) {
    return otherParent(childId, id);
  }
  return partnerId == null ? (partnerInBranch(id)?.partnerId ?? null) : null;
}

type Generation = {
  id: string;
  index: number;
  line: Line;
  partnerId: string | null;
  voice: StoryVoice;
};
