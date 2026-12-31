import { expect, test } from 'vitest';
import { isInWeek, summaryWeek } from '#source/infrastructure/week-summary/summary-week';

const LAST_SUNDAY = '2026-12-27T12:00:00.000Z';
const SUNDAY_BEFORE = '2026-12-20T12:00:00.000Z';

test('closes the week on Sunday at the hour of the letter', () => {
  const moments = ['2026-12-27T12:00:00Z', '2026-12-31T04:00:00Z', '2027-01-03T11:59:59Z'];
  for (const moment of moments) {
    const { end, start } = summaryWeek(new Date(moment));
    expect(end.toISOString()).toBe(LAST_SUNDAY);
    expect(start.toISOString()).toBe(SUNDAY_BEFORE);
  }
});

test('counts each moment in one week only', () => {
  const week = summaryWeek(new Date(LAST_SUNDAY));
  expect(isInWeek(week, LAST_SUNDAY)).toBe(true);
  expect(isInWeek(week, SUNDAY_BEFORE)).toBe(false);
  expect(isInWeek(week, 'soon')).toBe(false);
});
