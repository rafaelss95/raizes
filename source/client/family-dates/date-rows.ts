import type { Anniversary, UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { FamilyDates, Memory } from '#source/client/family-dates/family-dates';
import { monthsAndDaysUntil, startOfDay } from '#source/client/birthdays/upcoming-birthdays';
import { DateTrust } from '#source/client/family-dates/family-dates';
import { groupedBy } from '#source/client/family/grouped';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName, nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import {
  birthdaysCopy,
  monthTitleText,
  timeUntilTexts,
  turningAgeText,
} from '#source/client/texts/birthdays-texts';
import { coupleText, memoryNoteText, trustText } from '#source/client/texts/dates-texts';

export function birthdayNote({ age, person }: UpcomingBirthday): string {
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

export function monthsHtml(rows: ReadonlyArray<DateRow>, now: Date): string {
  const months = groupedBy(rows, ({ date }) => {
    const year = date.getFullYear();
    return monthTitleText(date.getMonth() + 1, year === now.getFullYear() ? null : year);
  });
  return [...months]
    .map(
      ([title, ofMonth]) =>
        `<section class="month"><h3>${title}</h3>${ofMonth.map((row) => rowHtml(row)).join('')}</section>`,
    )
    .join('');
}

export function peopleNames(people: ReadonlyArray<string>): string {
  const [first = '', second] = people.map((id) => nameWithSurname(id));
  return second == null ? first : coupleText(first, second);
}

export function trustHtml(trust: DateTrust): string {
  const text = trustText(trust);
  return text.length === 0 ? '' : `<span class="date-trust">${text}</span>`;
}

function birthdayRow(birthday: UpcomingBirthday, now: Date): DateRow {
  const { id } = birthday.person;
  return {
    date: birthday.date,
    monogramHtml: monogramHtml(id),
    name: nameWithSurname(id),
    note: birthdayNote(birthday),
    personId: id,
    remainingDayCount: birthday.remainingDayCount,
    timeUntil: timeUntilDate(birthday, now),
    trust: DateTrust.PROVEN,
  };
}

function memoryRow(memory: Memory, now: Date): DateRow {
  const { date, kind, people, place, remainingDayCount, trust, year } = memory;
  const [personId = '', partnerId] = people;
  const letters = people.map((id) => firstName(id).charAt(0)).join(' ');
  return {
    date,
    monogramHtml:
      partnerId == null ? monogramHtml(personId) : monogramHtml(personId, 'couple', letters),
    name: peopleNames(people),
    note: memoryNoteText(kind, year, place),
    personId,
    remainingDayCount,
    timeUntil: timeUntilDate(memory, now),
    trust,
  };
}

function rowHtml({ date, name, note, personId, timeUntil, trust, ...row }: DateRow): string {
  const times = timeUntil.map((part) => `<span>${part}</span>`).join(' ');
  return `<button class="birthday" type="button" data-go-to-person="${personId}" data-trust="${trust}"><span class="day">${date.getDate()}</span>${row.monogramHtml}<span class="who"><b>${escapedHtml(name)}</b><small>${escapedHtml(note)}</small>${trustHtml(trust)}</span><span class="remaining-time" data-part="remaining-time">${times}</span></button>`;
}

function timeUntilDate({ date, remainingDayCount }: Anniversary, now: Date): ReadonlyArray<string> {
  if (remainingDayCount === 1) {
    return [birthdaysCopy.tomorrow];
  }
  const { dayCount, monthCount } = monthsAndDaysUntil(startOfDay(now), date);
  return timeUntilTexts(monthCount, dayCount);
}

export type DateRow = Anniversary & RowTexts;

type RowTexts = {
  monogramHtml: string;
  name: string;
  note: string;
  personId: string;
  timeUntil: ReadonlyArray<string>;
  trust: DateTrust;
};
