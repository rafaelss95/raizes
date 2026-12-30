import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { exportTexts } from '#source/client/texts/export-texts';

const monthTags = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export function gedcomDate(fact: WrittenFact): string {
  const { card, text = '' } = fact;
  const limit = exportTexts.beforePattern.exec(text)?.groups?.limit;
  if (limit != null) {
    return `BEF ${limitText(limit)}`;
  }
  const date = readFactDate(text, card);
  return date == null ? birthdayPhrase(text) : knownDate(date, fact.isProbable === true);
}

export function gedcomDay(date: Date): string {
  return dayText(date.getDate(), date.getMonth() + 1, date.getFullYear());
}

function birthdayPhrase(text: string): string {
  const [birthday] = exportTexts.birthdayPattern.exec(text) ?? [];
  return birthday == null ? '' : `(${birthday})`;
}

function dayText(day: number, month: number, year: number): string {
  const parts = [day > 0 ? String(day) : [], monthTags[month - 1] ?? [], String(year)];
  return parts.flat().join(' ');
}

function knownDate(date: FactDate, isProbable: boolean): string {
  const written = dayText(date.day, date.month, date.year);
  if (date.isApproximate) {
    return `ABT ${written}`;
  }
  return isProbable ? `INT ${written} (${exportTexts.probable})` : written;
}

function limitText(limit: string): string {
  const [year = 0, month = 0, day = 0] = limit
    .split('/')
    .toReversed()
    .map((part) => numberFrom(part));
  return dayText(day, month, year);
}

export type WrittenFact = { card?: string | undefined; isProbable?: boolean; text?: string };
