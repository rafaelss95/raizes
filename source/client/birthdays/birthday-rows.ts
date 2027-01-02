import type { ListSection } from '#source/client/windows/growing-list';
import { missingDateIds, missingDateOf } from '#source/client/birthdays/missing-dates';
import { monogramHtml } from '#source/client/family/monogram';
import { escapedHtml } from '#source/client/page/dom';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';

export function missingDateButtonHtml(id: string): string {
  const { action, day, name, note } = missingDateOf(id);
  return `<button class="birthday" type="button" data-by-date="${id}" aria-expanded="false"><span class="day">${day}</span>${monogramHtml(id)}<span class="who"><b class="who-name">${escapedHtml(name)}</b><small class="who-detail">${escapedHtml(note)}</small></span><span class="add-date">${action}</span></button>`;
}

export function withoutBirthday(): ListSection {
  const rows = missingDateIds().map(
    (id) => (): string =>
      `<div class="by-date" data-part="by-date">${missingDateButtonHtml(id)}</div>`,
  );
  return {
    closing: '</section>',
    opening: `<section class="month without-date" data-rows><h3 class="month-title">${birthdaysCopy.withoutDate}</h3><p class="without-date-hint">${birthdaysCopy.withoutDateHint}</p>`,
    rows,
  };
}
