import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { personOf } from '#source/client/family/family-store';

const DAY_PATTERN = /(?:^|\D)(\d{2})\/(\d{2})(?!\d)/u;

export function birthdayInYear(year: number, month: number, day: number): Date {
  const lastDay = new Date(year, month, 0).getDate();
  return new Date(year, month - 1, Math.min(day, lastDay));
}

export function isBirthdayToday(id: string): boolean {
  const { isDeceased, shortBirth } = personOf(id);
  const [, day, month] = DAY_PATTERN.exec(shortBirth) ?? [];
  if (isDeceased === true || day == null || month == null) {
    return false;
  }
  const today = new Date();
  const birthday = birthdayInYear(today.getFullYear(), numberFrom(month), numberFrom(day));
  return birthday.getDate() === today.getDate() && birthday.getMonth() === today.getMonth();
}
