import type { SaidPlaces } from '#source/client/stories/life-sentences';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firmLevel, LinkLevel } from '#source/client/family/link-level';
import { byGender, parentIds } from '#source/client/family/relatives';
import {
  childWords,
  deathSentence,
  lifeClauses,
  placeFrom,
} from '#source/client/stories/life-sentences';
import { factOf, isNative, occupationsOf } from '#source/client/stories/story-facts';
import { fullName, fullNames, shortName, shortNames } from '#source/client/stories/story-names';
import { storiesTexts } from '#source/client/texts/stories-texts';

export function introduction(id: string, said: SaidPlaces): Sentences {
  const life = lifeClauses(id, said);
  const child = childWords(id);
  const first =
    life == null
      ? storiesTexts.comesNext(fullName(id), child)
      : `${fullName(id)}, ${child}, ${life}.`;
  return [first, ...occupationSentences(id)];
}

export function livesOf(ids: ReadonlyArray<string>, said: SaidPlaces): Sentences {
  return sharedOrigin(ids, said) ?? ids.flatMap((id) => lifeSentences(id, said));
}

export function partnerSentences(id: string, said: SaidPlaces): Sentences {
  const parents = parentIds(id);
  const life = lifeSentences(id, said);
  return [
    life,
    parents.length === 0 ? [] : [parentsSentence(id, parents, life.length > 0)],
    livesOf(parents, said),
    parents.flatMap((parent) => deathSentence(parent, said) ?? []),
  ].flat();
}

function lifeSentences(id: string, said: SaidPlaces): Sentences {
  const life = lifeClauses(id, said);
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

function occupationSentences(id: string, firstSubject = ''): Sentences {
  const person = personOf(id);
  const isAlive = person.isDeceased !== true;
  return occupationsOf(person).map((occupation, index) =>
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

function sharedOrigin(ids: ReadonlyArray<string>, said: SaidPlaces): Sentences | null {
  const places = ids.flatMap((id) => nativePlace(id) ?? []);
  const [first, second] = places;
  if (first == null || places.length !== ids.length || first.placeId !== second?.placeId) {
    return null;
  }
  const from = placeFrom(first.placeId, first.country, said);
  return [storiesTexts.natives(shortNames(ids), from)];
}

type NativePlace = { country: string; placeId: string };

export type Sentences = ReadonlyArray<string>;
