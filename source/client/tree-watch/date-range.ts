import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { WrittenDate } from '#source/client/family/written-moment';
import { momentIn, MomentLimit } from '#source/client/family/written-moment';
import { monthNames } from '#source/client/texts/month-names';

const APPROXIMATE_YEARS = 5;
const DAY_IN_MILLISECONDS = 86_400_000;
const DAYS_IN_YEAR = 365.25;
const LAST_MONTH = 12;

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
  const moment = momentIn(text);
  if (moment == null) {
    return null;
  }
  const { earliest } = rangeOf(moment.start);
  const { latest } = rangeOf(moment.end);
  switch (moment.limit) {
    case MomentLimit.AFTER:
      return { earliest, latest: Infinity };
    case MomentLimit.AROUND:
      return widened({ earliest, latest }, APPROXIMATE_YEARS);
    case MomentLimit.BEFORE:
      return { earliest: -Infinity, latest };
    case MomentLimit.BETWEEN:
    case MomentLimit.EXACT:
      return { earliest, latest };
  }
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

function monthNumber(name: string): number | null {
  const index = Object.values<string>(monthNames).indexOf(name.toLowerCase());
  return index === -1 ? null : index + 1;
}

function rangeOf({ day, month, year }: WrittenDate): DateRange {
  if (day > 0) {
    const exact = dayNumber(year, month, day);
    return { earliest: exact, latest: exact };
  }
  const lastMonth = month === 0 ? LAST_MONTH : month;
  return {
    earliest: dayNumber(year, Math.max(month, 1), 1),
    latest: dayNumber(year, lastMonth + 1, 0),
  };
}

export type DateRange = { earliest: number; latest: number };
