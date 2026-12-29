import { expect, test } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { StorageKey } from '#source/client/app/browser-storage';
import { viewState } from '#source/client/app/view-state';
import { dayKey } from '#source/client/birthdays/birthdays';
import {
  birthdaysCopy,
  monthTitleText,
  timeUntilTexts,
  todayCountText,
  todayTitleText,
  turningAgeText,
} from '#source/client/texts/birthdays-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';

const familyWithBirthdayToday = familyWithPerson('father', { shortBirth: 'n. 04/03/1970' });
const TODAY = '2026-03-04';
const today = { age: 56, day: 4, month: 3, nextYear: 2027 };
const wait = { days: 2, months: 1 };

function openBirthdays(look: WholePageLook = {}): void {
  openWholePage(look);
  controlMatching('[data-element="menu"] [data-opens="birthdays"]').fire('click');
}

test('lists the birthdays from today on', () => {
  openBirthdays({ family: familyWithBirthdayToday });
  const headings = controlsMatching('[data-element="birthdays-body"] h3').map(
    ({ textContent }) => textContent,
  );
  expect(headings).toStrictEqual([
    todayTitleText(today.day, today.month),
    monthTitleText(today.month, today.nextYear),
    birthdaysCopy.withoutDate,
  ]);
  expect(controlOf('birthdays-body').textContent).toContain(turningAgeText(today.age));
  expect(controlsMatching('[data-element="birthdays-modal"] .leaf-shower')).toHaveLength(1);
});

test('counts how long until a birthday this year', () => {
  openBirthdays({ family: familyWithPerson('father', { shortBirth: 'n. 05/03/1970' }) });
  expect(controlMatching('[data-go-to-person="father"]').textContent).toContain(
    birthdaysCopy.tomorrow,
  );
  openBirthdays({
    family: familyWithPerson('father', { shortBirth: 'n. 06/04/1970' }),
    isMotionReduced: true,
  });
  const row = controlMatching('[data-go-to-person="father"]');
  const times = row.querySelectorAll('.remaining-time span').map(({ textContent }) => textContent);
  expect(times).toStrictEqual(timeUntilTexts(wait.months, wait.days));
  expect(controlsMatching('[data-element="birthdays-modal"] .leaf-shower')).toHaveLength(0);
});

test('announces a birthday of today once a day', () => {
  openWholePage({ family: familyWithBirthdayToday });
  expect(controlOf('menu-today').textContent).toBe(todayCountText(1));
  expect(controlOf('menu-button').classList.contains('news')).toBe(true);
  openWholePage({ family: familyWithBirthdayToday, stored: { [StorageKey.MENU]: TODAY } });
  expect(controlOf('menu-button').classList.contains('news')).toBe(false);
  openWholePage();
  expect(controlOf('menu-today').textContent).toBe('');
});

test('writes the key of a day', () => {
  expect(dayKey(new Date(`${TODAY}T23:59`))).toBe(TODAY);
});

test('goes to the person of a birthday', () => {
  openBirthdays();
  controlMatching('[data-element="birthdays-body"] [data-go-to-person="child"] b').fire('click');
  expect(controlOf('birthdays-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('child');
});

test('closes with its button, outside the list and with Escape', () => {
  openBirthdays();
  const dialog = controlOf('birthdays-modal');
  controlOf('birthdays-body').click();
  expect(dialog.hidden).toBe(false);
  controlMatching('[data-element="birthdays-modal"] [data-dismiss]').fire('click');
  expect(dialog.hidden).toBe(true);
  dialog.hidden = false;
  dialog.click();
  expect(dialog.hidden).toBe(true);
  dialog.hidden = false;
  pressPageKey('Enter');
  expect(dialog.hidden).toBe(false);
  pressPageKey('Escape');
  expect(dialog.hidden).toBe(true);
});
