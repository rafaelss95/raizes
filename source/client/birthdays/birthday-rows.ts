import type { ListSection } from '#source/client/windows/growing-list';
import { readToldDates } from '#source/client/birthdays/told-dates';
import { peopleWithoutBirthday } from '#source/client/birthdays/upcoming-birthdays';
import { monogramHtml } from '#source/client/family/monogram';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import { birthdaysCopy, toldDateText } from '#source/client/texts/birthdays-texts';

const PAGE_LANGUAGE = 'pt-BR';

export function missingDateButtonHtml(id: string): string {
  const toldDate = readToldDates().get(id);
  const day = toldDate == null ? birthdaysCopy.unknownDay : String(toldDate.day);
  const note = toldDate == null ? roleInList(id) : toldDateText(toldDate);
  const action = toldDate == null ? birthdaysCopy.add : birthdaysCopy.correct;
  return `<button class="birthday" type="button" data-by-date="${id}" aria-expanded="false"><span class="day">${day}</span>${monogramHtml(id)}<span class="who"><b class="who-name">${escapedHtml(nameWithSurname(id))}</b><small class="who-detail">${escapedHtml(note)}</small></span><span class="add-date">${action}</span></button>`;
}

export function withoutBirthday(): ListSection {
  const ids = peopleWithoutBirthday()
    .map(({ id }) => id)
    .toSorted((one, other) =>
      nameWithSurname(one).localeCompare(nameWithSurname(other), PAGE_LANGUAGE),
    );
  const rows = ids.map(
    (id) => (): string =>
      `<div class="by-date" data-part="by-date">${missingDateButtonHtml(id)}</div>`,
  );
  return {
    closing: '</section>',
    opening: `<section class="month without-date" data-rows><h3 class="month-title">${birthdaysCopy.withoutDate}</h3><p class="without-date-hint">${birthdaysCopy.withoutDateHint}</p>`,
    rows,
  };
}
