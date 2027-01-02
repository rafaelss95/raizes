import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import {
  birthdaysCopy,
  invalidDayText,
  invalidMonthText,
  invalidYearText,
  missingDayText,
} from '#source/client/texts/birthdays-texts';

const EARLIEST_YEAR = 1900;
const LAST_DAY = 31;
const LAST_MONTH = 12;
const LEAP_YEAR = 2000;
const DATE_PART_LENGTH = 2;
const SHORT_NUMBER_PATTERN = /^\d{1,2}$/u;
const YEAR_LENGTH = 4;
const YEAR_PATTERN = /^\d{4}$/u;

export enum DateField {
  DAY = 'day',
  MONTH = 'month',
  YEAR = 'year',
}

export function birthDateProblem({ day, month, year }: TypedDate, today: Date): DateProblem | null {
  if (!isBetween(day, SHORT_NUMBER_PATTERN, [1, LAST_DAY])) {
    return { field: DateField.DAY, text: invalidDayText(1, LAST_DAY) };
  }
  if (!isBetween(month, SHORT_NUMBER_PATTERN, [1, LAST_MONTH])) {
    return { field: DateField.MONTH, text: invalidMonthText(1, LAST_MONTH) };
  }
  if (year.length > 0 && !isBetween(year, YEAR_PATTERN, [EARLIEST_YEAR, today.getFullYear()])) {
    return { field: DateField.YEAR, text: invalidYearText(YEAR_LENGTH) };
  }
  const yearNumber = year.length === 0 ? LEAP_YEAR : numberFrom(year);
  if (numberFrom(day) > new Date(yearNumber, numberFrom(month), 0).getDate()) {
    return { field: DateField.DAY, text: missingDayText(numberFrom(day), numberFrom(month), year) };
  }
  if (year.length > 0 && new Date(yearNumber, numberFrom(month) - 1, numberFrom(day)) > today) {
    return { field: DateField.YEAR, text: birthdaysCopy.futureDate };
  }
  return null;
}

export function writtenDate({ day, month, year }: TypedDate): string {
  const parts = [day, month].map((part) => part.padStart(DATE_PART_LENGTH, '0'));
  return [parts, year.length === 0 ? [] : [year]].flat().join('/');
}

function isBetween(
  text: string,
  pattern: RegExp,
  [first, last]: readonly [number, number],
): boolean {
  return pattern.test(text) && numberFrom(text) >= first && numberFrom(text) <= last;
}

export type DateProblem = { field: DateField; text: string };

export type TypedDate = Readonly<Record<DateField, string>>;
