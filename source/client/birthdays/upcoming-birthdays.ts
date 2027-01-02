import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { birthdayInYear } from '#source/client/family/birthday-today';
import { family, isGuest } from '#source/client/family/family-store';

const BIRTHDAY_PATTERN = /(?:^|\D)(\d{2})\/(\d{2})(?!\d)(?:\/(\d{4}))?/u;
const DAY_IN_MILLISECONDS = 86_400_000;
const MONTHS_IN_YEAR = 12;
const PAGE_LANGUAGE = 'pt-BR';

export function birthdayOf({ isDeceased, shortBirth }: Person): Birthday | null {
  const [, day, month, year] = BIRTHDAY_PATTERN.exec(shortBirth) ?? [];
  return isDeceased === true || day == null || month == null
    ? null
    : {
        day: numberFrom(day),
        month: numberFrom(month),
        year: year == null ? null : numberFrom(year),
      };
}

export function monthsAndDaysUntil(today: Date, date: Date): MonthsAndDays {
  const calendarMonthCount =
    (date.getFullYear() - today.getFullYear()) * MONTHS_IN_YEAR +
    date.getMonth() -
    today.getMonth();
  const monthCount =
    afterMonths(today, calendarMonthCount) > date ? calendarMonthCount - 1 : calendarMonthCount;
  return { dayCount: daysBetween(afterMonths(today, monthCount), date), monthCount };
}

export function nextAnniversary(now: Date, { day, month }: CalendarDay): Anniversary {
  const today = startOfDay(now);
  const thisYear = birthdayInYear(today.getFullYear(), month, day);
  const date = thisYear < today ? birthdayInYear(today.getFullYear() + 1, month, day) : thisYear;
  return { date, remainingDayCount: daysBetween(today, date) };
}

export function peopleWithoutBirthday(): ReadonlyArray<Person> {
  return isGuest()
    ? []
    : family().people.filter((person) => person.isDeceased !== true && !hasBirthday(person));
}

export function startOfDay(moment: Date): Date {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());
}

export function upcomingBirthdays(now: Date): ReadonlyArray<UpcomingBirthday> {
  const today = startOfDay(now);
  return family()
    .people.flatMap((person) => {
      const birthday = birthdayOf(person);
      if (birthday == null) {
        return [];
      }
      const anniversary = nextAnniversary(today, birthday);
      const { year } = birthday;
      const age = year == null ? null : anniversary.date.getFullYear() - year;
      return [{ ...anniversary, age, person }];
    })
    .toSorted(
      (one, other) =>
        one.remainingDayCount - other.remainingDayCount ||
        one.person.name.localeCompare(other.person.name, PAGE_LANGUAGE),
    );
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

export type Anniversary = { date: Date; remainingDayCount: number };

type BirthYear = { year: number | null };

type Birthday = BirthYear & CalendarDay;

type BirthdayPerson = { age: number | null; person: Person };

export type CalendarDay = { day: number; month: number };

export type MonthsAndDays = { dayCount: number; monthCount: number };

export type UpcomingBirthday = Anniversary & BirthdayPerson;
