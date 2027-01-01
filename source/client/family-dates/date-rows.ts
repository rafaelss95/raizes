import type { Anniversary, UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { FamilyDates, Memory } from '#source/client/family-dates/family-dates';
import type { ListSection } from '#source/client/windows/growing-list';
import { timeUntilDate } from '#source/client/family-dates/date-times';
import { birthdayKey, DateTrust, memoryKey } from '#source/client/family-dates/family-dates';
import { groupedBy } from '#source/client/family/grouped';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName, nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import { monthTitleText, turningAgeText } from '#source/client/texts/birthdays-texts';
import { coupleText, memoryNoteText, trustText } from '#source/client/texts/dates-texts';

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

export function monthList(rows: ReadonlyArray<DateRow>, now: Date): ReadonlyArray<ListSection> {
  const months = groupedBy(rows, ({ date }) => {
    const year = date.getFullYear();
    return monthTitleText(date.getMonth() + 1, year === now.getFullYear() ? null : year);
  });
  return [...months].map(([title, ofMonth]) => ({
    closing: '</section>',
    opening: `<section class="month" data-rows><h3 class="month-title">${title}</h3>`,
    rows: ofMonth.map((row) => (): string => rowHtml(row)),
  }));
}

export function openedDateHtml({ className, content, key, personId, trust }: OpenedDate): string {
  return `<div class="date-item"><button class="${className}" data-part="${className}" type="button" data-date="${escapedHtml(key)}" data-date-person="${personId}" data-trust="${trust}" aria-expanded="false">${content}</button><div class="date-details" hidden></div></div>`;
}

function peopleNames(people: ReadonlyArray<string>): string {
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
    key: birthdayKey(birthday),
    monogramHtml: monogramHtml(id),
    name: nameWithSurname(id),
    note: birthdayNote(birthday),
    personId: id,
    remainingDayCount: birthday.remainingDayCount,
    timeTexts: timeUntilDate(birthday, now),
    trust: DateTrust.PROVEN,
  };
}

function memoryRow(memory: Memory, now: Date): DateRow {
  const { date, kind, people, place, remainingDayCount, trust, year } = memory;
  const [personId = '', partnerId] = people;
  const letters = people.map((id) => firstName(id).charAt(0)).join(' ');
  return {
    date,
    key: memoryKey(memory),
    monogramHtml:
      partnerId == null ? monogramHtml(personId) : monogramHtml(personId, 'couple', letters),
    name: peopleNames(people),
    note: memoryNoteText(kind, year, place),
    personId,
    remainingDayCount,
    timeTexts: timeUntilDate(memory, now),
    trust,
  };
}

function rowHtml({ date, key, name, note, personId, timeTexts, trust, ...row }: DateRow): string {
  const times = timeTexts.map((part) => `<span class="remaining-part">${part}</span>`).join(' ');
  const content = `<span class="day">${date.getDate()}</span>${row.monogramHtml}<span class="who"><b class="who-name">${escapedHtml(name)}</b><small class="who-detail">${escapedHtml(note)}</small>${trustHtml(trust)}</span><span class="remaining-time" data-part="remaining-time">${times}</span>`;
  return openedDateHtml({ className: 'birthday', content, key, personId, trust });
}

export type DateRow = Anniversary & RowTexts;

type OpenedDate = {
  className: string;
  content: string;
  key: string;
  personId: string;
  trust: DateTrust;
};

type RowTexts = {
  key: string;
  monogramHtml: string;
  name: string;
  note: string;
  personId: string;
  timeTexts: ReadonlyArray<string>;
  trust: DateTrust;
};
