import type { WrittenDate, WrittenMoment } from '#source/client/family/written-moment';
import { momentIn, MomentLimit } from '#source/client/family/written-moment';
import { cardCopy } from '#source/client/texts/card-texts';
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

export function gedcomDate({ card = '', isProbable = false, text = '' }: WrittenFact): string {
  const moment = momentIn(text) ?? momentIn(card.replace(cardCopy.birthPrefix, ''));
  return moment == null ? birthdayPhrase(text) : knownDate(moment, isProbable);
}

export function gedcomDay(date: Date): string {
  return dayText({ day: date.getDate(), month: date.getMonth() + 1, year: date.getFullYear() });
}

function birthdayPhrase(text: string): string {
  const [birthday] = exportTexts.birthdayPattern.exec(text) ?? [];
  return birthday == null ? '' : `(${birthday})`;
}

function dayText({ day, month, year }: WrittenDate): string {
  const parts = [day > 0 ? String(day) : [], monthTags[month - 1] ?? [], String(year)];
  return parts.flat().join(' ');
}

function knownDate({ end, limit, start }: WrittenMoment, isProbable: boolean): string {
  const written = dayText(start);
  switch (limit) {
    case MomentLimit.AFTER:
      return `AFT ${written}`;
    case MomentLimit.AROUND:
      return `ABT ${written}`;
    case MomentLimit.BEFORE:
      return `BEF ${dayText(end)}`;
    case MomentLimit.BETWEEN:
      return `BET ${written} AND ${dayText(end)}`;
    case MomentLimit.EXACT:
      return isProbable ? `INT ${written} (${exportTexts.probable})` : written;
  }
}

export type WrittenFact = { card?: string | undefined; isProbable?: boolean; text?: string };
