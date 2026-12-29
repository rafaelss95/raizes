import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import { readToldDates } from '#source/client/birthdays/told-dates';
import {
  birthdaysByMonth,
  monthsAndDaysUntil,
  peopleWithoutBirthday,
  startOfDay,
  upcomingBirthdays,
} from '#source/client/birthdays/upcoming-birthdays';
import { monogramHtml } from '#source/client/family/monogram';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import {
  birthdaysCopy,
  monthTitleText,
  timeUntilTexts,
  todayTitleText,
  toldDateText,
  turningAgeText,
} from '#source/client/texts/birthdays-texts';

const PAGE_LANGUAGE = 'pt-BR';

export function birthdaysHtml(now: Date): string {
  const birthdays = upcomingBirthdays(now);
  const ofToday = birthdays.filter(({ remainingDayCount }) => remainingDayCount === 0);
  const later = birthdays.filter(({ remainingDayCount }) => remainingDayCount > 0);
  const months = birthdaysByMonth(later).map((birthdaysOfMonth) =>
    monthHtml(birthdaysOfMonth, now),
  );
  return [todayHtml(ofToday, now), ...months, withoutBirthdayHtml()].join('');
}

export function missingDateButtonHtml(id: string): string {
  const toldDate = readToldDates().get(id);
  const day = toldDate == null ? birthdaysCopy.unknownDay : String(toldDate.day);
  const note = toldDate == null ? roleInList(id) : toldDateText(toldDate);
  const action = toldDate == null ? birthdaysCopy.add : birthdaysCopy.correct;
  return `<button class="birthday" type="button" data-by-date="${id}" aria-expanded="false"><span class="day">${day}</span>${whoHtml(id, note)}<span class="add-date">${action}</span></button>`;
}

function birthdayHtml(birthday: UpcomingBirthday, now: Date): string {
  const { date, person } = birthday;
  return `<button class="birthday" type="button" data-go-to-person="${person.id}"><span class="day">${date.getDate()}</span>${whoHtml(person.id, noteText(birthday))}<span class="remaining-time">${remainingTimeHtml(birthday, now)}</span></button>`;
}

function monthHtml(birthdays: ReadonlyArray<UpcomingBirthday>, now: Date): string {
  const date = birthdays.at(0)?.date ?? now;
  const year = date.getFullYear() === now.getFullYear() ? null : date.getFullYear();
  const rows = birthdays.map((birthday) => birthdayHtml(birthday, now)).join('');
  return `<section class="month"><h3>${monthTitleText(date.getMonth() + 1, year)}</h3>${rows}</section>`;
}

function noteText({ age, person }: UpcomingBirthday): string {
  return [roleInList(person.id), age == null ? '' : turningAgeText(age)]
    .filter((part) => part.length > 0)
    .join(', ');
}

function remainingTimeHtml({ date, remainingDayCount }: UpcomingBirthday, now: Date): string {
  if (remainingDayCount === 1) {
    return birthdaysCopy.tomorrow;
  }
  const { dayCount, monthCount } = monthsAndDaysUntil(startOfDay(now), date);
  return timeUntilTexts(monthCount, dayCount)
    .map((part) => `<span>${part}</span>`)
    .join(' ');
}

function todayHtml(birthdays: ReadonlyArray<UpcomingBirthday>, now: Date): string | null {
  if (birthdays.length === 0) {
    return null;
  }
  const figures = birthdays.map(
    (birthday) =>
      `<button class="figure" type="button" data-go-to-person="${birthday.person.id}">${monogramHtml(birthday.person.id, 'larger')}<b>${escapedHtml(nameWithSurname(birthday.person.id))}</b><em>${escapedHtml(noteText(birthday))}</em></button>`,
  );
  return `<section class="today"><h3>${todayTitleText(now.getDate(), now.getMonth() + 1)}</h3><div>${figures.join('')}</div></section>`;
}

function whoHtml(id: string, note: string): string {
  return `${monogramHtml(id)}<span class="who"><b>${escapedHtml(nameWithSurname(id))}</b><small>${escapedHtml(note)}</small></span>`;
}

function withoutBirthdayHtml(): string | null {
  const ids = peopleWithoutBirthday()
    .map(({ id }) => id)
    .toSorted((one, other) =>
      nameWithSurname(one).localeCompare(nameWithSurname(other), PAGE_LANGUAGE),
    );
  if (ids.length === 0) {
    return null;
  }
  const rows = ids.map((id) => `<div class="by-date">${missingDateButtonHtml(id)}</div>`);
  return `<section class="month without-date"><h3>${birthdaysCopy.withoutDate}</h3><p>${birthdaysCopy.withoutDateHint}</p>${rows.join('')}</section>`;
}
