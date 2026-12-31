import { expect, test } from 'vitest';
import { calendarFile } from '#source/infrastructure/calendar-file';

const LONGEST_LINE_IN_BYTES = 75;
const LONG_NAME = 'ção '.repeat(LONGEST_LINE_IN_BYTES);
const NOW = new Date('2026-05-06T12:30:00.500Z');
const LINE_END = '\r\n';
const birthday = { day: 9, id: 'birthday child', month: 7, text: 'Birthday', year: null };

test('repeats each date every year, on the whole day', async () => {
  const file = await calendarFile([birthday], NOW);
  expect(file).toContain(`DTSTART;VALUE=DATE:20240709${LINE_END}RRULE:FREQ=YEARLY${LINE_END}`);
  expect(file).toContain(`DTSTAMP:20260506T123000Z${LINE_END}`);
  expect(file.startsWith(`BEGIN:VCALENDAR${LINE_END}`)).toBe(true);
  expect(file.endsWith(`END:VCALENDAR${LINE_END}`)).toBe(true);
});

test('keeps a birthday of the leap day in every year', async () => {
  const file = await calendarFile([{ ...birthday, day: 29, month: 2 }], NOW);
  expect(file).toContain('DTSTART;VALUE=DATE:20240229');
  expect(file).toContain('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1');
});

test('starts a memory the year after it happened', async () => {
  const file = await calendarFile([{ ...birthday, year: 2026 }], NOW);
  expect(file).toContain('DTSTART;VALUE=DATE:20270709');
});

test('tells no identifier of a person, and the same one in every reading', async () => {
  const first = await calendarFile([birthday], NOW);
  const second = await calendarFile([birthday], NOW);
  expect(first).toBe(second);
  expect(first).not.toContain('child');
});

test('escapes the text and folds a long line between characters', async () => {
  const file = await calendarFile([{ ...birthday, text: `One, two; ${LONG_NAME}` }], NOW);
  const lines = file.split(LINE_END);
  const sizes = lines.map((line) => new TextEncoder().encode(line).length);
  expect(Math.max(...sizes)).toBeLessThanOrEqual(LONGEST_LINE_IN_BYTES);
  expect(file.replaceAll(`${LINE_END} `, '')).toContain(
    String.raw`SUMMARY:One\, two\; ${LONG_NAME}`,
  );
});
