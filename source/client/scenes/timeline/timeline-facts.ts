import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { family, personOf } from '#source/client/family/family-store';
import { isFemale, partnerIds } from '#source/client/family/relatives';
import { monthNames } from '#source/client/texts/birthdays-texts';

const CARD_DATE_PATTERN = /(?<![~\d])\d\d\/\d\d\/\d{4}/u;
const CARD_YEAR_PATTERN = /~?\d{4}/u;
const FULL_DATE_PATTERN = /^(\d\d)\/(\d\d)\/(\d{4})/u;
const MONTH_PATTERN = /^([A-Za-zç]+)\/(\d{4})/u;
const MONTH_START_PATTERN = /^\D+\/\d{4}/u;
const MONTH_WEIGHT = 100;
const PLACE_PATTERN = /([^,;()\d]+\/[A-Z]{2})\b/u;
const exactDate = { day: 0, isApproximate: false, month: 0, place: '' };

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
    .flatMap((person) => [personFacts(person), marriageFacts(person)].flat())
    .toSorted(
      (one, other) =>
        one.year - other.year ||
        one.month - other.month ||
        one.day - other.day ||
        kindOrder.indexOf(one.kind) - kindOrder.indexOf(other.kind),
    );
}

export function placeIn(text: string): string {
  const [, place = ''] = PLACE_PATTERN.exec(text.replace(MONTH_START_PATTERN, '')) ?? [];
  return place.trim();
}

export function readFactDate(text = '', card = ''): FactDate | null {
  return writtenFactDate(text) ?? cardFactDate(card);
}

export function ageBetween(birth: FactDate | null, death: FactDate): number | null {
  if (birth == null || birth.day === 0 || death.day === 0) {
    return null;
  }
  const hasPassedBirthday = dayOfYear(death) >= dayOfYear(birth);
  return death.year - birth.year - (hasPassedBirthday ? 0 : 1);
}

function cardFactDate(card: string): FactDate | null {
  const [cardDate] = CARD_DATE_PATTERN.exec(card) ?? [];
  if (cardDate != null) {
    return writtenFactDate(cardDate);
  }
  const [cardYear] = CARD_YEAR_PATTERN.exec(card) ?? [];
  return cardYear == null
    ? null
    : {
        ...exactDate,
        isApproximate: cardYear.startsWith('~'),
        year: numberFrom(cardYear.replace('~', '')),
      };
}

function dayOfYear({ day, month }: FactDate): number {
  return month * MONTH_WEIGHT + day;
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
  const couple = isFemale(id) ? [partner, id] : [id, partner];
  const ofPartner = isToldByBoth ? personOf(partner).marriage : '';
  return factOf(FactKind.MARRIAGE, fullestDate([marriage, ofPartner]), couple);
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

function writtenFactDate(text: string): FactDate | null {
  const place = placeIn(text);
  const [, day, month, year] = FULL_DATE_PATTERN.exec(text) ?? [];
  if (year != null) {
    return {
      ...exactDate,
      day: numberFrom(day),
      month: numberFrom(month),
      place,
      year: numberFrom(year),
    };
  }
  const [, monthName = '', monthYear] = MONTH_PATTERN.exec(text) ?? [];
  if (monthYear == null) {
    return null;
  }
  const monthNumber = Object.values<string>(monthNames).indexOf(monthName.toLowerCase()) + 1;
  return { ...exactDate, month: monthNumber, place, year: numberFrom(monthYear) };
}

export type Fact = FactSubject & FactDate;

export type FactDate = {
  day: number;
  isApproximate: boolean;
  month: number;
  place: string;
  year: number;
};

type FactSubject = { age: number | null; kind: FactKind; people: ReadonlyArray<string> };
