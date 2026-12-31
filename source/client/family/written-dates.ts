import { numberFrom } from '@rafaelss95/toolkit/parsed-number';

const AGE_PATTERN = /(?<count>\d+)\s+(?<unit>ano|dia|mes|mês)/iu;
const APPROXIMATE_PATTERN = /cerca|mais ou menos|pouco mais/iu;
const DATE_PATTERN = /^(?:(?:(?<day>\d{2})\/)?(?<month>\d{2})\/)?(?<year>\d{4})$/u;
const DAYS_IN_MONTH = 30;
const LAST_MONTH = 12;
const MILLISECONDS_IN_DAY = 86_400_000;
const VAGUE_YEARS = 2;

export function birthSpanOf(age: string, date: string): DaySpan | null {
  const written = daySpanOf(date);
  const { count, unit } = AGE_PATTERN.exec(age)?.groups ?? {};
  if (written == null || count == null || unit == null) {
    return null;
  }
  const amount = numberFrom(count);
  const slack = APPROXIMATE_PATTERN.test(age) ? 1 : 0;
  const { end, start } = written;
  const unitName = unit.toLowerCase();
  if (unitName === 'ano') {
    return {
      end: yearsBefore(end, amount - slack * VAGUE_YEARS),
      start: yearsBefore(start, amount + 1 + slack * VAGUE_YEARS) + 1,
    };
  }
  const length = unitName === 'dia' ? 1 : DAYS_IN_MONTH;
  return { end: end - (amount - 1) * length, start: start - (amount + 1) * length };
}

export function daySpanOf(date: string): DaySpan | null {
  const { day, month, year } = DATE_PATTERN.exec(date)?.groups ?? {};
  if (year == null) {
    return null;
  }
  const start = dayOf(numberFrom(year), numberFrom(month ?? '1'), numberFrom(day ?? '1'));
  if (day != null) {
    return { end: start, start };
  }
  const lastMonth = month == null ? LAST_MONTH : numberFrom(month);
  return { end: dayOf(numberFrom(year), lastMonth + 1, 0), start };
}

export function gapBetween(one: DaySpan, other: DaySpan): number {
  return Math.max(one.start - other.end, other.start - one.end, 0);
}

function dayOf(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day) / MILLISECONDS_IN_DAY;
}

function yearsBefore(day: number, count: number): number {
  const date = new Date(day * MILLISECONDS_IN_DAY);
  return dayOf(date.getUTCFullYear() - count, date.getUTCMonth() + 1, date.getUTCDate());
}

export type DaySpan = { end: number; start: number };
