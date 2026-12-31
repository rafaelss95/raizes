import type { CalendarDate } from '#source/client/calendar/calendar-dates';
import { birthdayInYear } from '#source/client/family/birthday-today';
import { copy } from '#source/copy';
import { digestOf } from '#source/infrastructure/access';

const CONTINUATION = '\r\n ';
const DATE_PART_LENGTH = 2;
const FEBRUARY = 2;
const FIRST_YEAR = 2024;
const LAST_SURE_DAY = 28;
const LINE_END = '\r\n';
const MAXIMUM_LINE_BYTES = 74;
const STAMP_MARK_PATTERN = /[-:]|\.\d+/gu;
const SPECIAL_PATTERN = /[,;\\]/gu;
const UPDATE_INTERVAL = 'P1D';

export async function calendarFile(dates: ReadonlyArray<CalendarDate>, now: Date): Promise<string> {
  const stamp = now.toISOString().replaceAll(STAMP_MARK_PATTERN, '');
  const events = await Promise.all(dates.map((date) => eventLines(date, stamp)));
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${copy.calendar.name}//${copy.calendar.name}//PT-BR`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `NAME:${copy.calendar.name}`,
    `X-WR-CALNAME:${copy.calendar.name}`,
    `X-WR-CALDESC:${escapedText(copy.calendar.description)}`,
    `REFRESH-INTERVAL;VALUE=DURATION:${UPDATE_INTERVAL}`,
    `X-PUBLISHED-TTL:${UPDATE_INTERVAL}`,
    ...events.flat(),
    'END:VCALENDAR',
    '',
  ]
    .map((line) => foldedLine(line))
    .join(LINE_END);
}

function dayText(date: Date): string {
  const parts = [date.getMonth() + 1, date.getDate()];
  return [date.getFullYear(), ...parts.map((part) => twoDigits(part))].join('');
}

function escapedText(text: string): string {
  return text.replaceAll(SPECIAL_PATTERN, String.raw`\$&`);
}

async function eventLines(
  { day, id, month, text, year }: CalendarDate,
  stamp: string,
): Promise<ReadonlyArray<string>> {
  const firstYear = Math.max(FIRST_YEAR, (year ?? 0) + 1);
  const isLeapDay = month === FEBRUARY && day > LAST_SURE_DAY;
  return [
    'BEGIN:VEVENT',
    `UID:${await digestOf(id)}@raizes`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${dayText(birthdayInYear(firstYear, month, day))}`,
    `RRULE:FREQ=YEARLY${isLeapDay ? ';BYMONTH=2;BYMONTHDAY=-1' : ''}`,
    `SUMMARY:${escapedText(text)}`,
    'CLASS:PRIVATE',
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
  ];
}

function foldedLine(line: string): string {
  const encoder = new TextEncoder();
  let byteCount = 0;
  let folded = '';
  for (const character of line) {
    const { length } = encoder.encode(character);
    if (byteCount + length > MAXIMUM_LINE_BYTES) {
      folded += CONTINUATION;
      byteCount = 0;
    }
    folded += character;
    byteCount += length;
  }
  return folded;
}

function twoDigits(part: number): string {
  return String(part).padStart(DATE_PART_LENGTH, '0');
}
