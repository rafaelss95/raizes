import type { Person, Proof } from '#source/client/family/family-types';
import type { LifeEvent } from '#source/client/family/life-events';
import { ageBetween } from '#source/client/family/ages';
import { readFactDate } from '#source/client/family/fact-dates';
import { family, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { lifeEvents, momentOf } from '#source/client/family/life-events';
import { levelOf, LinkLevel } from '#source/client/family/link-level';
import { panelCopy } from '#source/client/texts/panel-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

const OCCUPATION_END_PATTERN = /[(.]/u;
const YEAR_PATTERN = /\d{4}/u;

export function ageAt(id: string, text: string | undefined): number | null {
  const { birth, shortBirth } = personOf(id);
  const date = readFactDate(text);
  const birthDate = readFactDate(birth, shortBirth);
  return date == null || birthDate?.isApproximate === true ? null : ageBetween(birthDate, date);
}

export function countriesOf({ places = [] }: Person): ReadonlyArray<string> {
  return places.flatMap(({ place }) => place.split(', ').at(-1) ?? []);
}

export function factOf(id: string, fact: LifeFact): StoryFact | null {
  const person = personOf(id);
  const event = eventOf(id, fact);
  const { text: moment } = momentOf(person, fact);
  if (event == null && moment.length === 0) {
    return null;
  }
  const isProbablePlace = event?.isProbable === true;
  return {
    country: event == null ? '' : countryOf(person, fact),
    isProbablePlace,
    moment,
    placeId: event?.placeId ?? null,
    trust: isProbablePlace ? LinkLevel.PROBABLE : trustOf(person, fact, moment),
  };
}

export function isNative(id: string): boolean {
  const { places = [] } = personOf(id);
  return storiesTexts.isNative(places.find(({ fact }) => fact === LifeFact.BIRTH)?.label ?? '');
}

export function occupationsOf({ details = [] }: Person): ReadonlyArray<Occupation> {
  return details.flatMap(({ label, text }) => {
    const isRank = storiesTexts.isRank(label);
    if (!isRank && !storiesTexts.isOccupation(label)) {
      return [];
    }
    const [name = ''] = text.split(OCCUPATION_END_PATTERN);
    const [year = null] = YEAR_PATTERN.exec(label) ?? [];
    return [{ isRank, name: name.trim().toLowerCase(), year }];
  });
}

export function placeOf(placeId: string): StoryPlace {
  const { fromText = '', inText = '', name = '', state = '' } = family().places[placeId] ?? {};
  return { fromText, inText, name, state };
}

function countryOf({ places = [] }: Person, fact: LifeFact): string {
  return (
    places
      .find((place) => place.fact === fact)
      ?.place.split(', ')
      .at(-1) ?? ''
  );
}

function eventOf(id: string, fact: LifeFact): LifeEvent | null {
  return lifeEvents(id).find((event) => event.fact === fact) ?? null;
}

function trustOf(person: Person, fact: LifeFact, moment: string): LinkLevel {
  const { proof, text = '' } = writtenFact(person, fact);
  if (proof != null) {
    return levelOf(proof);
  }
  if (panelCopy.isToldByFamily(text)) {
    return LinkLevel.FAMILY;
  }
  return moment.length === 0 || storiesTexts.isLoose(moment)
    ? LinkLevel.DOCUMENT
    : LinkLevel.PROBABLE;
}

function writtenFact(person: Person, fact: LifeFact): WrittenFact {
  switch (fact) {
    case LifeFact.BAPTISM:
      return { proof: person.baptismProof, text: person.baptism };
    case LifeFact.BIRTH:
      return { proof: person.birthProof, text: person.birth };
    case LifeFact.BURIAL:
    case LifeFact.DEATH:
      return { proof: person.deathProof, text: person.death };
    case LifeFact.LATER_MARRIAGE:
      return { proof: person.proof, text: '' };
    case LifeFact.MARRIAGE:
      return { proof: person.marriageProof, text: person.marriage };
  }
}

export type Occupation = { isRank: boolean; name: string; year: string | null };

export type StoryFact = {
  country: string;
  isProbablePlace: boolean;
  moment: string;
  placeId: string | null;
  trust: LinkLevel;
};

export type StoryPlace = { fromText: string; inText: string; name: string; state: string };

type WrittenFact = { proof: Proof | undefined; text: string | undefined };
