import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { Memory } from '#source/client/family-dates/family-dates';
import { isViewer } from '#source/client/app/viewer';
import { brazilianDay, brazilianDayKey } from '#source/client/family-dates/brazilian-day';
import {
  birthdaySentence,
  fullNames,
  looseKinship,
  memoryDateText,
  memorySentence,
} from '#source/client/family-dates/date-sentences';
import { datesOf, everyDate, isOfToday } from '#source/client/family-dates/family-dates';
import { personOf } from '#source/client/family/family-store';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  dateNoticesTexts,
  memoryNamesText,
  sentencesText,
} from '#source/client/texts/date-notices-texts';
import { trustText } from '#source/client/texts/dates-texts';

const BIRTHDAY_NAME = 'birthday';
const CENTURY = 100;
const DAY_SEPARATOR = '-';
const HALF_CENTURY = 50;
const YEARS_IN_DECADE = 10;

export function dateNotices(now: Date): ReadonlyArray<DateNotice> {
  const { birthdays, memories } = datesOf(brazilianDay(now), everyDate);
  const day = brazilianDayKey(now).replaceAll(DAY_SEPARATOR, '');
  return [
    birthdays.flatMap((birthday) =>
      isOfToday(birthday) && birthday.person.isPlaceholder !== true
        ? [birthdayNotice(birthday, day)]
        : [],
    ),
    memories.flatMap((memory) =>
      isOfToday(memory) && isWorthTelling(memory) ? [memoryNotice(memory, day)] : [],
    ),
  ].flat();
}

function birthdayNotice(birthday: UpcomingBirthday, day: string): DateNotice {
  const { id, name } = birthday.person;
  const shared = { id: [day, BIRTHDAY_NAME, id].join(DAY_SEPARATOR), people: [id] };
  if (isViewer(id)) {
    const { ownBirthday, ownBirthdayDetail } = dateNoticesTexts;
    return { ...shared, detail: ownBirthdayDetail, title: ownBirthday };
  }
  const detail = sentencesText([name, looseKinship(id)]);
  return { ...shared, detail, title: birthdaySentence(birthday) };
}

function isRound(yearCount: number): boolean {
  const step = yearCount <= CENTURY ? YEARS_IN_DECADE : HALF_CENTURY;
  return yearCount > 0 && yearCount % step === 0;
}

function isWorthTelling({ date, kind, people, year }: Memory): boolean {
  const yearCount = date.getFullYear() - year;
  if (people.some((id) => personOf(id).isDeceased !== true)) {
    return false;
  }
  switch (kind) {
    case FactKind.BAPTISM:
      return false;
    case FactKind.BIRTH:
      return isRound(yearCount);
    case FactKind.DEATH:
      return yearCount === 1 || isRound(yearCount);
    case FactKind.MARRIAGE:
      return isRound(yearCount);
  }
}

function memoryNotice(memory: Memory, day: string): DateNotice {
  const { kind, people, trust } = memory;
  const kinships = people.length === 1 ? people.map((id) => looseKinship(id)) : [];
  return {
    detail: sentencesText([
      memoryNamesText(kind, fullNames(people)),
      ...kinships,
      memoryDateText(memory),
      trustText(trust),
    ]),
    id: [day, kind, people.at(0) ?? ''].join(DAY_SEPARATOR),
    people,
    title: memorySentence(memory),
  };
}

export type DateNotice = {
  detail: string;
  id: string;
  people: ReadonlyArray<string>;
  title: string;
};
