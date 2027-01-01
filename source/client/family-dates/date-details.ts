import type { Anniversary, UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { Person } from '#source/client/family/family-types';
import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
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
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { godparentName } from '#source/client/family/godparents';
import { firstName } from '#source/client/family/names';
import { parentIds } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { factSourceHtml } from '#source/client/panel/source-links';
import {
  ageBetween,
  FactKind,
  placeIn,
  readFactDate,
} from '#source/client/scenes/timeline/timeline-facts';
import {
  ageAtText,
  dateDetailsTexts,
  openPersonText,
  personNoteText,
  yearsUntilText,
} from '#source/client/texts/date-sentences-texts';
import { godparentWithRemark } from '#source/client/texts/godparent-texts';
import { capitalized } from '#source/client/texts/joined-text';

const LIST_SEPARATOR = '; ';
const childKinds: ReadonlySet<FactKind> = new Set([FactKind.BAPTISM, FactKind.BIRTH]);
const lifeFacts = {
  [FactKind.BAPTISM]: LifeFact.BAPTISM,
  [FactKind.BIRTH]: LifeFact.BIRTH,
  [FactKind.DEATH]: LifeFact.DEATH,
  [FactKind.MARRIAGE]: LifeFact.MARRIAGE,
} satisfies Record<FactKind, LifeFact>;

export function dateDetailsHtml(key: string, now: Date): string {
  const { birthdays, memories } = datesOf(now, everyDate);
  const memory = memories.find((each) => memoryKey(each) === key);
  if (memory != null) {
    return detailsHtml({
      ...memory,
      isToldOnCard: isOfToday(memory),
      timeUntil: timeUntilDate(memory, now),
    });
  }
  const birthday = birthdays.find((each) => birthdayKey(each) === key);
  return birthday == null
    ? ''
    : detailsHtml({
        ...birthdayFact(birthday),
        isToldOnCard: false,
        timeUntil: timeUntilDate(birthday, now),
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

function actionsHtml(people: ReadonlyArray<string>): string {
  const isAlone = people.length === 1;
  const buttons = people.map((id) => {
    const text = isAlone ? dateDetailsTexts.openPerson : openPersonText(firstName(id));
    return `<button class="button" type="button" data-go-to-person="${id}">${escapedHtml(text)}</button>`;
  });
  return `<div class="button-row date-actions">${buttons.join('')}</div>`;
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

function detailsHtml(fact: DetailedFact): string {
  const { isToldOnCard, kind, people, place } = fact;
  const { age, kinship, parents, place: placeLabel, time } = dateDetailsTexts;
  const isNew = !isOfToday(fact);
  const [person] = people.map((id) => personOf(id));
  const lines = [
    isNew ? [lineHtml(dateDetailsTexts.people, fullNames(people))] : [],
    lineHtml(kinship, kinshipText(people)),
    isNew ? [lineHtml(time, timeText(fact))] : [],
    isToldOnCard ? [] : [lineHtml(placeLabel, place)],
    lineHtml(age, agesText(fact)),
    person == null || !childKinds.has(kind)
      ? []
      : [lineHtml(parents, fullNames(parentIds(person.id)))],
    person != null && kind === FactKind.BAPTISM
      ? [lineHtml(dateDetailsTexts.godparents, godparentsText(person))]
      : [],
    documentsHtml(fact),
  ].flat();
  const sentence = isToldOnCard
    ? ''
    : `<p class="date-sentence">${escapedHtml(pastSentence(fact))}</p>`;
  return `${sentence}${lines.join('')}${actionsHtml(people)}`;
}

function documentsHtml({ kind, people }: DetailedFact): string {
  const sources = new Set(
    people.flatMap((id) => personOf(id).factSources?.[lifeFacts[kind]] ?? []),
  );
  const links = [...sources].flatMap((source) => {
    const link = factSourceHtml(source);
    return link.length === 0 ? [] : [`<div>${link}</div>`];
  });
  const { document, documents } = dateDetailsTexts;
  return links.length === 0
    ? ''
    : detailLineHtml(links.length === 1 ? document : documents, links.join(''));
}

function godparentsText({ godparents = [] }: Person): string {
  return godparents
    .map((godparent) => godparentWithRemark(godparentName(godparent), godparent))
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

function lineHtml(label: string, text: string | null): string {
  return text == null || text.length === 0 ? '' : detailLineHtml(label, escapedHtml(text));
}

function timeText({ date, timeUntil, year }: DetailedFact): string {
  const yearCount = year == null ? 0 : date.getFullYear() - year;
  return yearCount === 0
    ? capitalized(timeUntil.join(' '))
    : yearsUntilText(yearCount, timeUntil.join(' '));
}

type DatedFact = Anniversary & ToldFact;

type DetailedFact = DatedFact & ShownFact;

type ShownFact = { isToldOnCard: boolean; timeUntil: ReadonlyArray<string> };

type ToldFact = {
  day: number;
  kind: FactKind;
  month: number;
  people: ReadonlyArray<string>;
  place: string;
  year: number | null;
};
