import type { StoredPerson } from '#source/family-file/stored-family';
import { Proof } from '#source/client/family/family-types';
import { monthNames } from '#source/client/texts/birthdays-texts';
import { cardWords } from '#source/client/texts/family-file-texts';
import { dateWords } from '#source/client/texts/written-fact-texts';

const AROUND_MONTH_PATTERN = /^\p{L}+ de (?=\d{4})/u;
const BIRTHDAY_PATTERN = /^\d\d\/\d\d(?=[\s,]|$)/u;
const DATE_PATTERN = /^\d\d\/\d\d\/\d{4}|^\d{4}(?=[\s,]|$)|(?<=^\p{L}+\/)\d{4}/u;
const MONTH_LENGTH = 2;
const NAMED_MONTH_PATTERN = /^(?<name>\p{L}+) de (?<year>\d{4})/u;
const YEAR_PATTERN = /\d{4}/u;
const YEAR_START_PATTERN = /^\d{4}(?=[\s,]|$)/u;
const unsureProofs = new Set<Proof | undefined>([Proof.INDEXED, Proof.PROBABLE]);

export function birthCard({ baptism = '', birth = '' }: StoredPerson): string {
  const [baptismYear] = YEAR_PATTERN.exec(cardDate(baptism)) ?? [];
  const written = cardDate(birth);
  const date = written.length > 0 || baptismYear == null ? written : `~${baptismYear}`;
  return date.length === 0 ? '' : dateWords.born(date);
}

export function deathCard({ death = '', deathProof }: StoredPerson): string {
  const date = cardDate(death);
  const [year = ''] = YEAR_PATTERN.exec(date) ?? [];
  return unsureProofs.has(deathProof) ? year : date;
}

function aroundYear(text: string): string {
  const [year] = YEAR_START_PATTERN.exec(text.replace(AROUND_MONTH_PATTERN, '')) ?? [];
  return year == null ? '' : `~${year}`;
}

function cardDate(text: string): string {
  const around = text.replace(dateWords.aroundPattern, '');
  const birthday = text.replace(dateWords.birthdayPattern, '');
  if (around !== text) {
    return aroundYear(around);
  } else if (birthday !== text) {
    return BIRTHDAY_PATTERN.exec(birthday)?.at(0) ?? '';
  }
  const [date = monthDate(text)] = DATE_PATTERN.exec(text) ?? [];
  return date;
}

function monthDate(text: string): string {
  const { name = '', year = '' } = NAMED_MONTH_PATTERN.exec(text)?.groups ?? {};
  const month = Object.values<string>(monthNames).indexOf(name.toLowerCase()) + 1;
  return month === 0 ? '' : cardWords.month(String(month).padStart(MONTH_LENGTH, '0'), year);
}
