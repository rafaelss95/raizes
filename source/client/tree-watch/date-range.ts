import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { monthNames } from '#source/client/texts/birthdays-texts';
import { treeWatchWords } from '#source/client/texts/tree-watch-texts';
import { dateWords } from '#source/client/texts/written-fact-texts';

const APPROXIMATE_YEARS = 5;
const DAY_IN_MILLISECONDS = 86_400_000;
const DAY_PATTERN = /^(?<day>\d{1,2})\/(?<month>\d{1,2})\/(?<year>\d{4})(?!\d)/u;
const DAYS_IN_YEAR = 365.25;
const DIGIT_PATTERN = /^\d/u;
const LAST_MONTH = 12;
const MONTH_PATTERN = /^(?<month>\p{L}+)(?:\/| de )(?<year>\d{4})(?!\d)/u;
const YEAR_PATTERN = /^(?<year>\d{4})(?!\d)/u;

function dayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month - 1, day) / DAY_IN_MILLISECONDS);
}

export function dayText({ earliest }: DateRange): string {
  const [date = ''] = new Date(earliest * DAY_IN_MILLISECONDS).toISOString().split('T');
  return date.split('-').toReversed().join('/');
}

export function isExactDay({ earliest, latest }: DateRange): boolean {
  return earliest === latest;
}

export function namedDay(day: string, month: string, year: string): DateRange | null {
  const order = monthNumber(month);
  if (order == null) {
    return null;
  }
  const exact = dayNumber(numberFrom(year), order, numberFrom(day));
  return { earliest: exact, latest: exact };
}

export function overlaps(one: DateRange, other: DateRange): boolean {
  return one.earliest <= other.latest && other.earliest <= one.latest;
}

export function rangeIn(text: string | undefined): DateRange | null {
  const written = (text ?? '').trim();
  if (DIGIT_PATTERN.test(written)) {
    return plainRange(written);
  }
  const limit = dateWords.limitOf(written);
  if (limit != null) {
    const range = plainRange(written.slice(limit.length).trim());
    return range == null ? null : openRange(range, treeWatchWords.isBefore(limit));
  }
  const around = written.replace(dateWords.aroundPattern, '');
  const range = plainRange(around);
  return range == null || around === written ? range : widened(range, APPROXIMATE_YEARS);
}

export function widened({ earliest, latest }: DateRange, years: number): DateRange {
  const slack = years * DAYS_IN_YEAR;
  return { earliest: earliest - slack, latest: latest + slack };
}

export function yearsBefore(day: number, years: number): number {
  return day - years * DAYS_IN_YEAR;
}

export function yearsBetween(from: number, to: number): number {
  return (to - from) / DAYS_IN_YEAR;
}

function monthRange(name: string, year: number): DateRange | null {
  const month = monthNumber(name);
  return month == null
    ? null
    : { earliest: dayNumber(year, month, 1), latest: dayNumber(year, month + 1, 0) };
}

function monthNumber(name: string): number | null {
  const index = Object.values<string>(monthNames).indexOf(name.toLowerCase());
  return index === -1 ? null : index + 1;
}

function openRange({ earliest, latest }: DateRange, isBefore: boolean): DateRange {
  return isBefore ? { earliest: -Infinity, latest } : { earliest, latest: Infinity };
}

function plainRange(text: string): DateRange | null {
  const { day, month, year } = DAY_PATTERN.exec(text)?.groups ?? {};
  if (day != null) {
    const exact = dayNumber(numberFrom(year), numberFrom(month), numberFrom(day));
    return { earliest: exact, latest: exact };
  }
  const alone = YEAR_PATTERN.exec(text)?.groups?.year;
  if (alone != null) {
    return yearRange(numberFrom(alone));
  }
  const named = MONTH_PATTERN.exec(text)?.groups;
  return named == null ? null : monthRange(named.month ?? '', numberFrom(named.year));
}

function yearRange(year: number): DateRange {
  return { earliest: dayNumber(year, 1, 1), latest: dayNumber(year, LAST_MONTH + 1, 0) };
}

export type DateRange = { earliest: number; latest: number };
