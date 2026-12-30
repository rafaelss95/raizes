import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { monthNames } from '#source/client/texts/birthdays-texts';
import { dateWords } from '#source/client/texts/written-fact-texts';

const DAY_AND_MONTH_PATTERN = /^(\d{1,2})\/(\d{1,2})$/u;
const FULL_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/u;
const LEAP_YEAR = 2000;
const MONTH_COUNT = 12;
const MONTH_NAME_PATTERN = /^(\p{L}+)(?:\/| de )(\d{4})$/u;
const MONTH_NUMBER_PATTERN = /^(\d{1,2})\/(\d{4})$/u;
const PART_LENGTH = 2;
export const exampleDates = { day: '15/03/1950', month: '03/1950', year: '1950' };
const YEAR_PATTERN = /^\d{4}$/u;

export function writtenDateOrNull(typed: string, today: Date): WrittenDate | null {
  const text = typed.trim();
  const birthday = text.replace(dateWords.birthdayPattern, '');
  const around = text.replace(dateWords.aroundPattern, '');
  if (birthday !== text || DAY_AND_MONTH_PATTERN.test(text)) {
    return birthdayOrNull(birthday);
  } else if (around !== text) {
    return YEAR_PATTERN.test(around) &&
      isPast({ day: 1, month: 1, year: numberFrom(around) }, today)
      ? { card: `~${around}`, text: dateWords.around(around) }
      : null;
  }
  const limit = dateWords.limitOf(text);
  const rest = limit == null ? text : text.slice(limit.length).trim();
  const date = plainDateOrNull(rest, today);
  return date == null || limit == null
    ? date
    : { card: '', text: `${limit.charAt(0).toUpperCase()}${limit.slice(1)} ${date.text}` };
}

function birthdayOrNull(text: string): WrittenDate | null {
  const [, day = '', month = ''] = DAY_AND_MONTH_PATTERN.exec(text) ?? [];
  if (day.length === 0 || !isInMonth(numberFrom(day), numberFrom(month), LEAP_YEAR)) {
    return null;
  }
  const date = joined([day, month]);
  return { card: date, text: dateWords.birthday(date) };
}

function isInMonth(day: number, month: number, year: number): boolean {
  return (
    month >= 1 && month <= MONTH_COUNT && day >= 1 && day <= new Date(year, month, 0).getDate()
  );
}

function isPast({ day, month, year }: DateParts, today: Date): boolean {
  return year > 0 && new Date(year, month - 1, day) <= today;
}

function joined(parts: ReadonlyArray<string>): string {
  return parts.map((part) => part.padStart(PART_LENGTH, '0')).join('/');
}

function monthDateOrNull(month: number, year: string, today: Date): WrittenDate | null {
  const name = monthNames[month - 1];
  return name != null && isPast({ day: 1, month, year: numberFrom(year) }, today)
    ? { card: year, text: `${name}/${year}` }
    : null;
}

function namedMonthOrNull(text: string, today: Date): WrittenDate | null {
  const [, name = '', year = ''] = MONTH_NAME_PATTERN.exec(text) ?? [];
  const index = Object.values<string>(monthNames).indexOf(name.toLowerCase());
  return index === -1 ? null : monthDateOrNull(index + 1, year, today);
}

function numberedDateOrNull(text: string, today: Date): WrittenDate | null {
  const [, day = '', month = '', year = ''] = FULL_DATE_PATTERN.exec(text) ?? [];
  if (year.length === 0) {
    return null;
  }
  const parts = { day: numberFrom(day), month: numberFrom(month), year: numberFrom(year) };
  const date = joined([day, month, year]);
  const isDate = isInMonth(parts.day, parts.month, parts.year) && isPast(parts, today);
  return isDate ? { card: date, text: date } : null;
}

function numberedMonthOrNull(text: string, today: Date): WrittenDate | null {
  const [, month = '', year = ''] = MONTH_NUMBER_PATTERN.exec(text) ?? [];
  return year.length === 0 ? null : monthDateOrNull(numberFrom(month), year, today);
}

function plainDateOrNull(text: string, today: Date): WrittenDate | null {
  return (
    yearOrNull(text, today) ??
    numberedDateOrNull(text, today) ??
    numberedMonthOrNull(text, today) ??
    namedMonthOrNull(text, today)
  );
}

function yearOrNull(text: string, today: Date): WrittenDate | null {
  const isYear =
    YEAR_PATTERN.test(text) && isPast({ day: 1, month: 1, year: numberFrom(text) }, today);
  return isYear ? { card: text, text } : null;
}

type DateParts = { day: number; month: number; year: number };

export type WrittenDate = { card: string; text: string };
