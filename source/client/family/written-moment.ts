import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { momentWords } from '#source/client/texts/moment-words';
import { monthNames } from '#source/client/texts/month-names';

const DATE_PART_LENGTH = 2;
const LAST_YEAR_OF_DECADE = 9;
const NOTE_START = '(';

export enum MomentLimit {
  AFTER = 'after',
  AROUND = 'around',
  BEFORE = 'before',
  BETWEEN = 'between',
  EXACT = 'exact',
}

const readers = [
  { limit: MomentLimit.BEFORE, pattern: momentWords.orBeforePattern },
  { limit: MomentLimit.AFTER, pattern: momentWords.orAfterPattern },
  { limit: MomentLimit.BETWEEN, pattern: momentWords.betweenPattern },
  { limit: MomentLimit.BEFORE, pattern: momentWords.beforePattern },
  { limit: MomentLimit.AFTER, pattern: momentWords.afterPattern },
  { limit: MomentLimit.AROUND, pattern: momentWords.aroundPattern },
  { limit: MomentLimit.EXACT, pattern: momentWords.exactPattern },
] as const;
const readMoments = new Map<string, ReadMoment>();

export function dayText({ day, month, year }: WrittenDate): string {
  const parts = [day, month].flatMap((part) =>
    part === 0 ? [] : [String(part).padStart(DATE_PART_LENGTH, '0')],
  );
  return [...parts, year].join('/');
}

export function momentIn(text = ''): WrittenMoment | null {
  const known = readMoments.get(text) ?? { moment: readMoment(text) };
  readMoments.set(text, known);
  return known.moment;
}

export function yearOf({ end, limit, start }: WrittenMoment): number {
  switch (limit) {
    case MomentLimit.AFTER:
    case MomentLimit.AROUND:
      return start.year;
    case MomentLimit.BEFORE:
      return end.year;
    case MomentLimit.BETWEEN:
    case MomentLimit.EXACT:
      return start.year;
  }
}

function dateIn(text: string): WrittenDate | null {
  const { day = '0', month, name = '', year } = momentWords.datePattern.exec(text)?.groups ?? {};
  const named = monthNumber(name);
  return year == null || (name.length > 0 && named === 0)
    ? null
    : { day: numberFrom(day), month: numberFrom(month ?? String(named)), year: numberFrom(year) };
}

function decadeIn(written: string): WrittenMoment | null {
  const { date } = momentWords.decadePattern.exec(written)?.groups ?? {};
  if (date == null) {
    return null;
  }
  const start = { day: 0, month: 0, year: numberFrom(date) };
  const end = { ...start, year: start.year + LAST_YEAR_OF_DECADE };
  return { end, limit: MomentLimit.BETWEEN, start };
}

function momentWith({ limit, pattern }: MomentReader, written: string): WrittenMoment | null {
  const { date = '', day, last = date } = pattern.exec(written)?.groups ?? {};
  const end = dateIn(last);
  const start = day == null || end == null ? dateIn(date) : { ...end, day: numberFrom(day) };
  return start == null || end == null ? null : { end, limit, start };
}

function monthNumber(name: string): number {
  return Object.values<string>(monthNames).indexOf(name.toLowerCase()) + 1;
}

function readMoment(text: string): WrittenMoment | null {
  const [fact = ''] = text.split(NOTE_START);
  const written = fact.trim();
  const [moment = null] = [
    decadeIn(written),
    ...readers.map((reader) => momentWith(reader, written)),
  ].flatMap((found) => found ?? []);
  return moment;
}

type MomentReader = (typeof readers)[number];

type ReadMoment = { moment: WrittenMoment | null };

export type WrittenDate = { readonly day: number; readonly month: number; readonly year: number };

export type WrittenMoment = {
  readonly end: WrittenDate;
  readonly limit: MomentLimit;
  readonly start: WrittenDate;
};
