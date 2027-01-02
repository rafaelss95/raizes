import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Family, Person, PersonPlace } from '#source/client/family/family-types';
import type { WrittenMoment } from '#source/client/family/written-moment';
import { family, findPerson } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { shortPersonName } from '#source/client/family/names';
import { momentIn, yearOf } from '#source/client/family/written-moment';
import { cardCopy } from '#source/client/texts/card-texts';
import { lifeCopy } from '#source/client/texts/life-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { momentText } from '#source/client/texts/written-moment-texts';

const YEAR_PATTERN = /\b(?:1\d{3}|20\d{2})\b/u;
const childFacts = [LifeFact.BIRTH, LifeFact.BAPTISM] as const;
const eventsByFamily = new WeakMap<Family, ReadonlyMap<string, ReadonlyArray<LifeEvent>>>();
const factOrder = [
  LifeFact.BIRTH,
  LifeFact.BAPTISM,
  LifeFact.MARRIAGE,
  null,
  LifeFact.LATER_MARRIAGE,
  LifeFact.DEATH,
  LifeFact.BURIAL,
];
const firstFacts = new Set<LifeFact | null>([LifeFact.BIRTH, LifeFact.BAPTISM]);
const lastFacts = new Set<LifeFact | null>([LifeFact.DEATH, LifeFact.BURIAL]);

export function birthPlaceCount(personId: string): number {
  const births = lifeEvents(personId).filter(({ fact }) => fact === LifeFact.BIRTH);
  return new Set(births.map(({ placeId }) => placeId)).size;
}

export function lifeEvents(personId: string): ReadonlyArray<LifeEvent> {
  const loaded = family();
  const known = eventsByFamily.get(loaded) ?? eventsByPerson(loaded);
  eventsByFamily.set(loaded, known);
  return known.get(personId) ?? [];
}

function childEvents(
  person: Person,
  own: ReadonlyMap<string, ReadonlyArray<LifeEvent>>,
): ReadonlyArray<LifeEvent> {
  if (person.isDeceased !== true) {
    return [];
  }
  const seen = new Set(own.get(person.id)?.map(({ placeId }) => placeId));
  const events = person.children.flatMap((childId) => {
    const child = findPerson(childId);
    const source = childOrigin(own.get(childId) ?? []);
    if (child == null || source == null) {
      return [];
    }
    const label = lifeCopy.ofChild(source.label, shortPersonName(child));
    const isCertain =
      child.mother === person.id &&
      source.fact === LifeFact.BIRTH &&
      !isWeakLinkBetween(person.id, childId);
    const isProbable = !isCertain || source.isProbable;
    return [{ ...source, detail: '', fact: null, isProbable, label }];
  });
  return events.toSorted(inLifeOrder).filter(({ placeId }) => {
    const isNew = !seen.has(placeId);
    seen.add(placeId);
    return isNew;
  });
}

function childOrigin(events: ReadonlyArray<LifeEvent>): LifeEvent | null {
  const origin = childFacts
    .map((fact) => events.find((event) => event.fact === fact && event.year != null))
    .find((event) => event != null && family().places[event.placeId]?.area == null);
  return origin ?? null;
}

function eventOf(person: Person, personPlace: PersonPlace): ReadonlyArray<LifeEvent> {
  const { fact = null, isProbable = false, label, place } = personPlace;
  const match = knownPlace(family().places, place);
  if (match == null) {
    return [];
  }
  const [labelYear = null] = fact == null ? (YEAR_PATTERN.exec(label) ?? []) : [];
  const { text, year } = fact == null ? { text: '', year: labelYear } : momentOf(person, fact);
  const moment = { date: text, year: year == null ? null : numberFrom(year) };
  return [{ ...match, ...moment, fact, isProbable, label: shownLabel(personPlace, moment.date) }];
}

function eventsByPerson({ people }: Family): ReadonlyMap<string, ReadonlyArray<LifeEvent>> {
  const own = new Map(
    people.map((person) => [
      person.id,
      (person.places ?? []).flatMap((place) => eventOf(person, place)),
    ]),
  );
  return new Map(
    people.map((person) => [
      person.id,
      [own.get(person.id) ?? [], childEvents(person, own)].flat().toSorted(inLifeOrder),
    ]),
  );
}

function factTexts(person: Person, fact: LifeFact): ReadonlyArray<string | undefined> {
  const detail = person.details?.find((candidate) => candidate.fact === fact)?.text;
  switch (fact) {
    case LifeFact.BAPTISM:
      return [person.baptism, detail];
    case LifeFact.BIRTH:
      return [person.birth, detail, person.shortBirth];
    case LifeFact.BURIAL:
      return [detail];
    case LifeFact.DEATH:
      return [person.death, detail, person.shortDeath];
    case LifeFact.LATER_MARRIAGE:
      return [detail];
    case LifeFact.MARRIAGE:
      return [person.marriage, detail];
  }
}

function inLifeOrder(one: LifeEvent, other: LifeEvent): number {
  return (
    momentWeight(one) - momentWeight(other) ||
    factOrder.indexOf(one.fact) - factOrder.indexOf(other.fact)
  );
}

export function momentOf(person: Person, fact: LifeFact): Moment {
  const moment = writtenMomentOf(person, fact);
  if (moment != null) {
    return { text: momentText(moment), year: String(yearOf(moment)) };
  }
  const isAfterDeath = fact === LifeFact.BURIAL;
  return { text: '', year: isAfterDeath ? momentOf(person, LifeFact.DEATH).year : null };
}

function momentWeight({ fact, year }: LifeEvent): number {
  if (year != null) {
    return year;
  }
  if (firstFacts.has(fact)) {
    return Number.MIN_SAFE_INTEGER;
  }
  return lastFacts.has(fact) ? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER - 1;
}

function shownLabel({ fact, label }: PersonPlace, date: string): string {
  const isBirth = fact === LifeFact.BIRTH;
  const birthLabel = date.length === 0 ? panelCopy.birthplace : panelCopy.birth;
  return isBirth ? birthLabel : label;
}

export function writtenMomentOf(person: Person, fact: LifeFact): WrittenMoment | null {
  const [moment = null] = factTexts(person, fact).flatMap(
    (text) => momentIn(text?.replace(cardCopy.birthPrefix, '')) ?? [],
  );
  return moment;
}

export type LifeEvent = {
  date: string;
  detail: string;
  fact: LifeFact | null;
  isProbable: boolean;
  label: string;
  placeId: string;
  year: number | null;
};

export type Moment = { text: string; year: string | null };
