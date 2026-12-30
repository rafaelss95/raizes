import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Family, Person, PersonPlace } from '#source/client/family/family-types';
import { family, findPerson } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { shortPersonName } from '#source/client/family/names';
import { areFormerSpouses } from '#source/client/family/relatives';
import { lifeCopy } from '#source/client/texts/life-texts';

const MOMENT_PATTERN = /(?<![\d.])(?:\d\d\/\d\d\/|\p{L}+\/)?(?<year>1\d{3}|20\d\d)(?![\d.])/u;
const YEAR_PATTERN = /\b(?:1\d{3}|20\d\d)\b/u;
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
  return person.children.flatMap((childId) => {
    const child = findPerson(childId);
    const otherParentId = child?.father === person.id ? child.mother : child?.father;
    if (child == null || (otherParentId != null && areFormerSpouses(person.id, otherParentId))) {
      return [];
    }
    const events = own.get(childId) ?? [];
    const source = childFacts
      .map((fact) => events.find((event) => event.fact === fact && event.year != null))
      .find((event) => event != null && family().places[event.placeId]?.area == null);
    if (source == null || seen.has(source.placeId)) {
      return [];
    }
    seen.add(source.placeId);
    const label = lifeCopy.ofChild(source.label, shortPersonName(child));
    return [{ ...source, detail: '', fact: null, isProbable: true, label }];
  });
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
  return [{ ...match, ...moment, fact, isProbable, label }];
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

function momentOf(person: Person, fact: LifeFact): Moment {
  for (const text of factTexts(person, fact)) {
    const [beforeAside = ''] = text?.split('(') ?? [];
    const found = MOMENT_PATTERN.exec(beforeAside);
    if (found == null) {
      continue;
    }
    const [date] = found;
    const before = beforeAside.slice(0, found.index);
    return { text: lifeCopy.moment(before, date), year: found.groups?.year ?? null };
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

export type LifeEvent = {
  date: string;
  detail: string;
  fact: LifeFact | null;
  isProbable: boolean;
  label: string;
  placeId: string;
  year: number | null;
};

type Moment = { text: string; year: string | null };
