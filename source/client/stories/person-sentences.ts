import type { StoryVoice } from '#source/client/stories/story-voice';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firmLevel, LinkLevel } from '#source/client/family/link-level';
import { byGender, parentIds } from '#source/client/family/relatives';
import {
  childWords,
  deathSentences,
  lifeClauses,
  placeFrom,
} from '#source/client/stories/life-sentences';
import { factOf, isNative, occupationsOf } from '#source/client/stories/story-facts';
import { fullName, fullNames, shortName, subjectOf } from '#source/client/stories/story-names';
import { nextOf } from '#source/client/stories/story-voice';
import { capitalized } from '#source/client/texts/joined-text';
import { storiesTexts } from '#source/client/texts/stories-texts';

export function introduction(
  id: string,
  voice: StoryVoice,
  { isFirstInCountry, marriageYear }: IntroductionContext,
): Sentences {
  const life = lifeClauses(id, voice);
  const child = childWords(id);
  const name = fullName(id);
  const subject = subjectOf(id);
  const occupations = occupationSentences(id, '', marriageYear);
  if (isFirstInCountry) {
    const lived = life == null ? [] : [`${capitalized(subject)} ${life}.`];
    return [storiesTexts.firstInCountry(name, child), lived, occupations].flat();
  }
  const options =
    life == null
      ? storiesTexts.comesNext(name, child)
      : storiesTexts.introduced({ child, life, name, subject });
  return [nextOf(voice, options), ...occupations];
}

export function livesOf(ids: ReadonlyArray<string>, voice: StoryVoice): Sentences {
  return sharedOrigin(ids, voice) ?? ids.flatMap((id) => lifeSentences(id, voice));
}

export function partnerSentences(id: string, voice: StoryVoice): Sentences {
  const parents = parentIds(id);
  const lifeTexts = lifeSentences(id, voice);
  return [
    lifeTexts,
    parents.length === 0 ? [] : [parentsSentence(id, parents, lifeTexts.length > 0)],
    livesOf(parents, voice),
    deathSentences(parents, voice),
  ].flat();
}

function lifeSentences(id: string, voice: StoryVoice): Sentences {
  const life = lifeClauses(id, voice);
  return life == null
    ? occupationSentences(id, shortName(id))
    : [`${shortName(id)} ${life}.`, ...occupationSentences(id)];
}

function nativePlace(id: string): NativePlace | null {
  const birth = factOf(id, LifeFact.BIRTH);
  if (birth?.placeId == null) {
    return null;
  }
  const { country, moment, placeId, trust } = birth;
  const isBare = moment.length === 0 && occupationSentences(id).length === 0;
  const isSure = trust === LinkLevel.DOCUMENT && factOf(id, LifeFact.BAPTISM) == null;
  const isOnlyNative = isBare && isSure && isNative(id);
  return isOnlyNative ? { country, placeId } : null;
}

function occupationSentences(id: string, firstSubject = '', toldYear = ''): Sentences {
  const person = personOf(id);
  const isAlive = person.isDeceased !== true;
  const untold = occupationsOf(person).filter(({ year }) => year == null || year !== toldYear);
  return untold.map((occupation, index) =>
    storiesTexts.occupation({ ...occupation, isAlive, subject: index === 0 ? firstSubject : '' }),
  );
}

function parentsSentence(
  id: string,
  parents: ReadonlyArray<string>,
  isIntroduced: boolean,
): string {
  const word = byGender(id, storiesTexts.childWords);
  const level = firmLevel(id);
  const child = storiesTexts.childOf(word, fullNames(parents), level);
  return storiesTexts.toldAsChild(isIntroduced ? '' : shortName(id), child);
}

function sharedOrigin(ids: ReadonlyArray<string>, voice: StoryVoice): Sentences | null {
  const places = ids.flatMap((id) => nativePlace(id) ?? []);
  const [first, second] = places;
  if (first == null || places.length !== ids.length || first.placeId !== second?.placeId) {
    return null;
  }
  const from = placeFrom(first.placeId, first.country, voice);
  return [storiesTexts.natives(from)];
}

type IntroductionContext = { isFirstInCountry: boolean; marriageYear: string };

type NativePlace = { country: string; placeId: string };

export type Sentences = ReadonlyArray<string>;
