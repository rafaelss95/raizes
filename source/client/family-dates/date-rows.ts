import type { Anniversary, UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { FamilyDates, Memory } from '#source/client/family-dates/family-dates';
import { timeUntilDate } from '#source/client/family-dates/date-times';
import { birthdayKey, DateTrust, memoryKey } from '#source/client/family-dates/family-dates';
import { groupedBy } from '#source/client/family/grouped';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { monthTitleText, turningAgeText } from '#source/client/texts/birthdays-texts';
import { coupleText, memoryNoteText } from '#source/client/texts/dates-texts';

function birthdayNote({ age, person }: UpcomingBirthday): string {
  return [roleInList(person.id), age == null ? '' : turningAgeText(age)]
    .filter((part) => part.length > 0)
    .join(', ');
}

export function dateRows({ birthdays, memories }: FamilyDates, now: Date): ReadonlyArray<DateRow> {
  return [
    birthdays.map((birthday) => birthdayRow(birthday, now)),
    memories.map((memory) => memoryRow(memory, now)),
  ]
    .flat()
    .toSorted((one, other) => one.remainingDayCount - other.remainingDayCount);
}

export function monthsOf(rows: ReadonlyArray<DateRow>, now: Date): ReadonlyArray<DateMonth> {
  const months = groupedBy(rows, ({ date }) => {
    const year = date.getFullYear();
    return monthTitleText(date.getMonth() + 1, year === now.getFullYear() ? null : year);
  });
  return [...months].map(([title, ofMonth]) => ({ rows: ofMonth, title }));
}

function peopleNames(people: ReadonlyArray<string>): string {
  const [first = '', second] = people.map((id) => nameWithSurname(id));
  return second == null ? first : coupleText(first, second);
}

function birthdayRow(birthday: UpcomingBirthday, now: Date): DateRow {
  const { id } = birthday.person;
  return {
    date: birthday.date,
    key: birthdayKey(birthday),
    name: nameWithSurname(id),
    note: birthdayNote(birthday),
    people: [id],
    remainingDayCount: birthday.remainingDayCount,
    timeTexts: timeUntilDate(birthday, now),
    trust: DateTrust.PROVEN,
  };
}

function memoryRow(memory: Memory, now: Date): DateRow {
  const { date, kind, people, place, remainingDayCount, trust, year } = memory;
  return {
    date,
    key: memoryKey(memory),
    name: peopleNames(people),
    note: memoryNoteText(kind, year, place),
    people,
    remainingDayCount,
    timeTexts: timeUntilDate(memory, now),
    trust,
  };
}

export type DateMonth = { rows: ReadonlyArray<DateRow>; title: string };

export type DateRow = Anniversary & RowTexts;

type RowTexts = {
  key: string;
  name: string;
  note: string;
  people: ReadonlyArray<string>;
  timeTexts: ReadonlyArray<string>;
  trust: DateTrust;
};
