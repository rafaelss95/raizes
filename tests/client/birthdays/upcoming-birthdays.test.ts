import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import {
  monthsAndDaysUntil,
  peopleWithoutBirthday,
  upcomingBirthdays,
} from '#source/client/birthdays/upcoming-birthdays';
import { dateList } from '#source/client/family-dates/dates-html';
import { dayKey } from '#source/client/family-dates/dates-window';
import { everyDate } from '#source/client/family-dates/family-dates';
import { setFamily } from '#source/client/family/family-store';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';
import { listHtml } from '#tests/support/list-html';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  viewState.rootId = 'child';
});

test.each([
  ['before the day', '2026-03-01T00:00', '2026-03-02, 1 day, 25 years'],
  ['on the day', '2026-03-02T15:00', '2026-03-02, 0 day, 25 years'],
  ['after the day', '2026-03-03T00:00', '2027-03-02, 364 day, 26 years'],
])('finds the next birthday %s', (_moment, now, expected) => {
  const birthdays = upcomingBirthdays(new Date(now)).map(
    ({ age, date, remainingDayCount }) => `${dayKey(date)}, ${remainingDayCount} day, ${age} years`,
  );
  expect(birthdays).toStrictEqual([expected]);
});

test('leaves out of the undated people those who died', () => {
  const ids = peopleWithoutBirthday().map(({ id }) => id);
  expect(ids).toContain('grandmother');
  expect(ids).not.toContain('grandfather');
});

test.each([
  ['2026-01-31T00:00', '2026-02-28T00:00', '1 and 0'],
  ['2026-01-31T00:00', '2026-03-01T00:00', '1 and 1'],
  ['2026-12-20T00:00', '2027-01-10T00:00', '0 and 21'],
])('counts months and days from %s to %s', (from, to, expected) => {
  const { dayCount, monthCount } = monthsAndDaysUntil(new Date(from), new Date(to));
  expect(`${monthCount} and ${dayCount}`).toBe(expected);
});

test('writes who celebrates today and the undated people', () => {
  const html = listHtml(dateList(new Date('2026-03-02T00:00'), everyDate));
  expect(html).toContain('data-part="figure"');
  expect(html).toContain(birthdaysCopy.withoutDate);
  expect(html).not.toContain('null');
});

test('writes tomorrow for a birthday one day away', () => {
  const html = listHtml(dateList(new Date('2026-03-01T00:00'), everyDate));
  expect(html).toContain(birthdaysCopy.tomorrow);
});

test('names a day by year, month and day', () =>
  expect(dayKey(new Date('2026-03-02T00:00'))).toBe('2026-03-02'));
