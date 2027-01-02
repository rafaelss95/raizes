import type { WrittenMoment } from '#source/client/family/written-moment';
import type { StoredPerson } from '#source/family-file/stored-family';
import { Proof } from '#source/client/family/family-types';
import { dayText, momentIn, MomentLimit } from '#source/client/family/written-moment';
import { dateWords } from '#source/client/texts/written-fact-texts';

const BIRTHDAY_PATTERN = /^\d{2}\/\d{2}(?=[\s,]|$)/u;
const YEAR_PATTERN = /\d{4}/u;
const unsureProofs = new Set<Proof | undefined>([Proof.INDEXED, Proof.PROBABLE]);

export function birthCard({ baptism = '', birth = '' }: StoredPerson): string {
  const [baptismYear] = YEAR_PATTERN.exec(cardDate(baptism) ?? '') ?? [];
  const date = cardDate(birth) ?? (baptismYear == null ? null : `~${baptismYear}`);
  return date == null ? '' : dateWords.born(date);
}

export function deathCard({ death = '', deathProof }: StoredPerson): string {
  const date = cardDate(death) ?? '';
  const [year = ''] = YEAR_PATTERN.exec(date) ?? [];
  return unsureProofs.has(deathProof) ? year : date;
}

function birthdayText(text: string): string | null {
  const birthday = text.replace(dateWords.birthdayPattern, '');
  return birthday === text ? null : (BIRTHDAY_PATTERN.exec(birthday)?.at(0) ?? null);
}

function cardDate(text: string): string | null {
  const moment = momentIn(text);
  return birthdayText(text) ?? (moment == null ? null : momentCard(moment));
}

function momentCard({ end, limit, start }: WrittenMoment): string | null {
  switch (limit) {
    case MomentLimit.AFTER:
      return null;
    case MomentLimit.AROUND:
      return `~${String(start.year)}`;
    case MomentLimit.BEFORE:
      return null;
    case MomentLimit.BETWEEN:
      return start.year === end.year ? String(start.year) : null;
    case MomentLimit.EXACT:
      return dayText(start);
  }
}
