import { personOf } from '#source/client/family/family-store';

const DAY_PATTERN = /(?:^|\D)(\d{2})\/(\d{2})(?!\d)/u;

export function isBirthdayToday(id: string): boolean {
  const { isDeceased, shortBirth } = personOf(id);
  const [, day, month] = DAY_PATTERN.exec(shortBirth) ?? [];
  const today = new Date();
  return (
    isDeceased !== true && Number(day) === today.getDate() && Number(month) === today.getMonth() + 1
  );
}
