import type { FactDate } from '#source/client/family/fact-dates';
import type { Person } from '#source/client/family/family-types';
import { ageBetween } from '#source/client/family/ages';
import { readFactDate } from '#source/client/family/fact-dates';
import { family, personOf } from '#source/client/family/family-store';
import { isFemale, partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';

export enum FactKind {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  DEATH = 'death',
  MARRIAGE = 'marriage',
}

const kindOrder = [FactKind.MARRIAGE, FactKind.DEATH, FactKind.BIRTH, FactKind.BAPTISM];

export function collectFacts(): ReadonlyArray<Fact> {
  const { people } = family();
  return people
    .flatMap((person) =>
      [personFacts(person), marriageFacts(person), laterMarriageFacts(person)].flat(),
    )
    .toSorted(
      (one, other) =>
        one.year - other.year ||
        one.month - other.month ||
        one.day - other.day ||
        kindOrder.indexOf(one.kind) - kindOrder.indexOf(other.kind),
    );
}

function coupleOf(id: string, partner: string): ReadonlyArray<string> {
  return isFemale(id) ? [partner, id] : [id, partner];
}

function factOf(
  kind: FactKind,
  date: FactDate | null,
  people: ReadonlyArray<string>,
  age: number | null = null,
): ReadonlyArray<Fact> {
  return date == null ? [] : [{ ...date, age, kind, people }];
}

function marriageFacts(person: Person): ReadonlyArray<Fact> {
  const { id, marriage } = person;
  const partner = marriedPartner(person);
  if (partner == null) {
    return [];
  }
  const isToldByBoth = marriedPartner(personOf(partner)) === id;
  if (isToldByBoth && isLaterInTree(id, partner)) {
    return [];
  }
  const ofPartner = isToldByBoth ? personOf(partner).marriage : '';
  return factOf(FactKind.MARRIAGE, fullestDate([marriage, ofPartner]), coupleOf(id, partner));
}

function marriedPartner({ id, marriage }: Person): string | null {
  if (readFactDate(marriage) == null) {
    return null;
  }
  const partners = partnerIds(id);
  const [onlyPartner = null] = partners.length === 1 ? partners : [];
  return partners.find((partner) => personOf(partner).marriage === marriage) ?? onlyPartner;
}

function fullestDate(texts: ReadonlyArray<string | undefined>): FactDate | null {
  const dates = texts.flatMap((text) => readFactDate(text) ?? []);
  const [first = null] = dates;
  const date = dates.find(({ day }) => day > 0) ?? first;
  if (date == null) {
    return null;
  }
  const withPlace = dates.find((other) => other.place.length > 0 && isSameDate(date, other));
  return { ...date, place: date.place || (withPlace?.place ?? '') };
}

function isLaterInTree(id: string, partner: string): boolean {
  const { people } = family();
  return people.find((person) => person.id === id || person.id === partner)?.id === partner;
}

function isSameDate(one: FactDate, other: FactDate): boolean {
  return (
    one.year === other.year &&
    isSameOrUnknown(one.month, other.month) &&
    isSameOrUnknown(one.day, other.day)
  );
}

function isSameOrUnknown(one: number, other: number): boolean {
  return one === other || one === 0 || other === 0;
}

function laterMarriageFacts({ id, marriage }: Person): ReadonlyArray<Fact> {
  return partnerIds(id).flatMap((partner) => {
    const told = toldMarriageOf(id, partner);
    const isKnown =
      told == null || told.text === marriage || told.text === personOf(partner).marriage;
    return isKnown || isLaterInTree(id, partner)
      ? []
      : factOf(FactKind.MARRIAGE, readFactDate(told.text), coupleOf(id, partner));
  });
}

function personFacts(person: Person): ReadonlyArray<Fact> {
  const { baptism, birth, death, id, shortBirth, shortDeath } = person;
  const birthDate = readFactDate(birth, shortBirth);
  const deathDate = readFactDate(death, shortDeath);
  const age = deathDate == null ? null : ageBetween(birthDate, deathDate);
  return [
    factOf(FactKind.BIRTH, birthDate, [id]),
    factOf(FactKind.BAPTISM, readFactDate(baptism), [id]),
    factOf(FactKind.DEATH, deathDate, [id], age),
  ].flat();
}

export type Fact = FactSubject & FactDate;

type FactSubject = { age: number | null; kind: FactKind; people: ReadonlyArray<string> };
