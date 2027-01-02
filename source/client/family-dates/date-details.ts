import type { Anniversary, UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { FactDate } from '#source/client/family/fact-dates';
import type { Person } from '#source/client/family/family-types';
import type { LifeLength } from '#source/client/texts/date-sentences-texts';
import { birthdayOf, monthsAndDaysUntil } from '#source/client/birthdays/upcoming-birthdays';
import { fullNames, looseKinship, pastSentence } from '#source/client/family-dates/date-sentences';
import { timeUntilDate } from '#source/client/family-dates/date-times';
import {
  birthdayKey,
  datesOf,
  everyDate,
  isOfToday,
  memoryKey,
} from '#source/client/family-dates/family-dates';
import { ageBetween } from '#source/client/family/ages';
import { placeIn, readFactDate } from '#source/client/family/fact-dates';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { godparentGroups, groupText } from '#source/client/family/godparent-groups';
import { firstName } from '#source/client/family/names';
import { parentIds } from '#source/client/family/relatives';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  ageAtText,
  dateDetailsTexts,
  openPersonText,
  personNoteText,
  yearsUntilText,
} from '#source/client/texts/date-sentences-texts';
import { capitalized } from '#source/client/texts/joined-text';

const LIST_SEPARATOR = '; ';
const childKinds: ReadonlySet<FactKind> = new Set([FactKind.BAPTISM, FactKind.BIRTH]);
const lifeFacts = {
  [FactKind.BAPTISM]: LifeFact.BAPTISM,
  [FactKind.BIRTH]: LifeFact.BIRTH,
  [FactKind.DEATH]: LifeFact.DEATH,
  [FactKind.MARRIAGE]: LifeFact.MARRIAGE,
} satisfies Record<FactKind, LifeFact>;

export function dateDetails(key: string, now: Date): DateDetails | null {
  const { birthdays, memories } = datesOf(now, everyDate);
  const memory = memories.find((each) => memoryKey(each) === key);
  if (memory != null) {
    return detailsOf({
      ...memory,
      isToldOnCard: isOfToday(memory),
      timeTexts: timeUntilDate(memory, now),
    });
  }
  const birthday = birthdays.find((each) => birthdayKey(each) === key);
  return birthday == null
    ? null
    : detailsOf({
        ...birthdayFact(birthday),
        isToldOnCard: false,
        timeTexts: timeUntilDate(birthday, now),
      });
}

export function lifeLength(birth: FactDate | null, date: FactDate): LifeLength | null {
  const yearCount = birth?.isApproximate === true ? null : ageBetween(birth, date);
  if (birth == null || yearCount == null || yearCount < 0) {
    return null;
  }
  const [first, last] = [birth, date].map(({ day, month, year }) => new Date(year, month - 1, day));
  if (first == null || last == null || first > last) {
    return null;
  }
  const { dayCount, monthCount } = monthsAndDaysUntil(first, last);
  return { dayCount, monthCount, yearCount };
}

function actionsOf(people: ReadonlyArray<string>): ReadonlyArray<DateAction> {
  const isAlone = people.length === 1;
  return people.map((personId) => ({
    personId,
    text: isAlone ? dateDetailsTexts.openPerson : openPersonText(firstName(personId)),
  }));
}

function agesText(fact: DetailedFact): string | null {
  const { day, kind, month, people, place, year } = fact;
  if (kind === FactKind.BIRTH || year == null) {
    return null;
  }
  const date = { day, isApproximate: false, month, place, year };
  const ages = people.flatMap((id) => {
    const { birth, shortBirth } = personOf(id);
    const length = lifeLength(readFactDate(birth, shortBirth), date);
    return length == null ? [] : [{ id, text: ageAtText(length) }];
  });
  return ages
    .map(({ id, text }) => (people.length === 1 ? text : personNoteText(firstName(id), text)))
    .join(LIST_SEPARATOR);
}

function birthdayFact({ date, person, remainingDayCount }: UpcomingBirthday): DatedFact {
  const { birth = '', id } = person;
  const birthday = birthdayOf(person);
  return {
    date,
    day: birthday?.day ?? date.getDate(),
    kind: FactKind.BIRTH,
    month: birthday?.month ?? date.getMonth() + 1,
    people: [id],
    place: placeIn(birth),
    remainingDayCount,
    year: birthday?.year ?? null,
  };
}

function detailsOf(fact: DetailedFact): DateDetails {
  const { isToldOnCard, kind, people, place } = fact;
  const { age, godparents, kinship, parents, place: placeLabel, time } = dateDetailsTexts;
  const isNew = !isOfToday(fact);
  const [person] = people.map((id) => personOf(id));
  const lines = [
    { label: dateDetailsTexts.people, text: isNew ? fullNames(people) : '' },
    { label: kinship, text: kinshipText(people) },
    { label: time, text: isNew ? timeText(fact) : '' },
    { label: placeLabel, text: isToldOnCard ? '' : place },
    { label: age, text: agesText(fact) ?? '' },
    {
      label: parents,
      text: person == null || !childKinds.has(kind) ? '' : fullNames(parentIds(person.id)),
    },
    {
      label: godparents,
      text: person == null || kind !== FactKind.BAPTISM ? '' : godparentsText(person),
    },
  ];
  return {
    actions: actionsOf(people),
    lines: lines.filter(({ text }) => text.length > 0),
    sentence: isToldOnCard ? '' : pastSentence(fact),
    sources: sourcesOf(fact),
  };
}

function godparentsText({ godparents = [] }: Person): string {
  return godparentGroups(godparents)
    .map((group) => groupText(group))
    .join(LIST_SEPARATOR);
}

function kinshipText(people: ReadonlyArray<string>): string {
  const kinships = people.flatMap((id) => {
    const text = looseKinship(id);
    return text.length === 0
      ? []
      : [people.length === 1 ? text : personNoteText(firstName(id), text.toLowerCase())];
  });
  return kinships.join(LIST_SEPARATOR);
}

function sourcesOf({ kind, people }: DetailedFact): ReadonlyArray<string> {
  return [...new Set(people.flatMap((id) => personOf(id).factSources?.[lifeFacts[kind]] ?? []))];
}

function timeText({ date, timeTexts, year }: DetailedFact): string {
  const yearCount = year == null ? 0 : date.getFullYear() - year;
  return yearCount === 0
    ? capitalized(timeTexts.join(' '))
    : yearsUntilText(yearCount, timeTexts.join(' '));
}

export type DateAction = { personId: string; text: string };

export type DateDetails = {
  actions: ReadonlyArray<DateAction>;
  lines: ReadonlyArray<DateLine>;
  sentence: string;
  sources: ReadonlyArray<string>;
};

type DateLine = { label: string; text: string };

type DatedFact = Anniversary & ToldFact;

type DetailedFact = DatedFact & ShownFact;

type ShownFact = { isToldOnCard: boolean; timeTexts: ReadonlyArray<string> };

type ToldFact = {
  day: number;
  kind: FactKind;
  month: number;
  people: ReadonlyArray<string>;
  place: string;
  year: number | null;
};
