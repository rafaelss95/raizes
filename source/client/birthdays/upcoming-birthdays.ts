import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { birthdayInYear } from '#source/client/family/birthday-today';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { monthNameOf } from '#source/client/texts/birthdays-texts';

const BIRTHDAY_PATTERN = /(?:^|\D)(\d{2})\/(\d{2})(?!\d)(?:\/(\d{4}))?/u;
const DAY_IN_MILLISECONDS = 86_400_000;
const MONTHS_IN_YEAR = 12;
const PAGE_LANGUAGE = 'pt-BR';

export function monthsAndDaysUntil(today: Date, date: Date): MonthsAndDays {
  const calendarMonthCount =
    (date.getFullYear() - today.getFullYear()) * MONTHS_IN_YEAR +
    date.getMonth() -
    today.getMonth();
  const monthCount =
    afterMonths(today, calendarMonthCount) > date ? calendarMonthCount - 1 : calendarMonthCount;
  return { dayCount: daysBetween(afterMonths(today, monthCount), date), monthCount };
}

export function peopleWithoutBirthday(): ReadonlyArray<Person> {
  return family().people.filter((person) => person.isDeceased !== true && !hasBirthday(person));
}

export function startOfDay(moment: Date): Date {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());
}

export function upcomingBirthdays(now: Date): ReadonlyArray<UpcomingBirthday> {
  const today = startOfDay(now);
  return family()
    .people.flatMap((person) => {
      const [, day, month, year] = BIRTHDAY_PATTERN.exec(person.shortBirth) ?? [];
      if (person.isDeceased === true || day == null || month == null) {
        return [];
      }
      const birthdayOf = (inYear: number): Date =>
        birthdayInYear(inYear, numberFrom(month), numberFrom(day));
      const thisYear = birthdayOf(today.getFullYear());
      const date = thisYear < today ? birthdayOf(today.getFullYear() + 1) : thisYear;
      const age = year == null ? null : date.getFullYear() - numberFrom(year);
      return [{ age, date, person, remainingDayCount: daysBetween(today, date) }];
    })
    .toSorted(
      (one, other) =>
        one.remainingDayCount - other.remainingDayCount ||
        one.person.name.localeCompare(other.person.name, PAGE_LANGUAGE),
    );
}

export function birthdaysByMonth(
  birthdays: ReadonlyArray<UpcomingBirthday>,
): ReadonlyArray<ReadonlyArray<UpcomingBirthday>> {
  const months = groupedBy(
    birthdays,
    ({ date }) => `${monthNameOf(date.getMonth() + 1)} ${date.getFullYear()}`,
  );
  return [...months.values()];
}

function afterMonths(date: Date, monthCount: number): Date {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + monthCount + 1, 0).getDate();
  return new Date(
    date.getFullYear(),
    date.getMonth() + monthCount,
    Math.min(date.getDate(), lastDay),
  );
}

function daysBetween(first: Date, second: Date): number {
  return Math.round((second.getTime() - first.getTime()) / DAY_IN_MILLISECONDS);
}

function hasBirthday(person: Person): boolean {
  return BIRTHDAY_PATTERN.test(person.shortBirth);
}

export type MonthsAndDays = { dayCount: number; monthCount: number };

export type UpcomingBirthday = {
  age: number | null;
  date: Date;
  person: Person;
  remainingDayCount: number;
};
