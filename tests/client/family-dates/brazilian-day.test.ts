import { expect, test } from 'vitest';
import { brazilianDay, brazilianDayKey } from '#source/client/family-dates/brazilian-day';

const LAST_DAY = 31;

test('changes the day at midnight in Brazil', () => {
  const before = new Date('2027-01-01T02:59:00Z');
  expect(brazilianDayKey(before)).toBe('2026-12-31');
  expect(brazilianDay(before).getDate()).toBe(LAST_DAY);
  expect(brazilianDay(before).getHours()).toBe(0);
  expect(brazilianDayKey(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01');
});
