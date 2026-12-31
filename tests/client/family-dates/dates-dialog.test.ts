import { expect, test } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { StorageKey } from '#source/client/app/browser-storage';
import { viewState } from '#source/client/app/view-state';
import { dayKey } from '#source/client/family-dates/dates-dialog';
import { DateGroup } from '#source/client/family-dates/family-dates';
import { LifeFact } from '#source/client/family/family-types';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  birthdaysCopy,
  monthTitleText,
  timeUntilTexts,
  todayCountText,
  todayTitleText,
} from '#source/client/texts/birthdays-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/dialog-presses';
import { familyWithPerson, sampleDocument } from '#tests/support/scene-family';

const familyWithBirthdayToday = familyWithPerson('father', { shortBirth: 'n. 04/03/1970' });
const TODAY = '2026-03-04';
const today = { day: 4, month: 3, nextYear: 2027 };
const BIRTH_MONTH = 2;
const DEATH_MONTH = 4;
const wait = { days: 2, months: 1 };

function openDates(look: WholePageLook = {}): void {
  openWholePage(look);
  controlMatching('[data-element="menu"] [data-opens="dates"]').fire('click');
}

function pressedFilters(): ReadonlyArray<string | undefined> {
  return controlsMatching('[data-element="dates-filters"] button').flatMap((button) =>
    button.getAttribute('aria-pressed') === 'true'
      ? [button.dataset.dateGroup ?? button.dataset.dateKind]
      : [],
  );
}

test('lists the birthdays from today on', () => {
  openDates({ family: familyWithBirthdayToday });
  const headings = controlsMatching('[data-element="dates-body"] h3').map(
    ({ textContent }) => textContent,
  );
  expect(headings).toStrictEqual([
    todayTitleText(today.day, today.month),
    monthTitleText(DEATH_MONTH, null),
    monthTitleText(BIRTH_MONTH, today.nextYear),
    monthTitleText(today.month, today.nextYear),
    birthdaysCopy.withoutDate,
  ]);
  expect(controlOf('dates-body').textContent).toContain('faz 56 anos hoje');
  expect(controlsMatching('[data-element="dates-modal"] .leaf-shower')).toHaveLength(1);
});

test('counts how long until a birthday this year', () => {
  openDates({ family: familyWithPerson('father', { shortBirth: 'n. 05/03/1970' }) });
  expect(controlMatching('[data-date-person="father"]').textContent).toContain(
    birthdaysCopy.tomorrow,
  );
  openDates({
    family: familyWithPerson('father', { shortBirth: 'n. 06/04/1970' }),
    isMotionReduced: true,
  });
  const row = controlMatching('[data-date-person="father"]');
  const times = row.querySelectorAll('.remaining-time span').map(({ textContent }) => textContent);
  expect(times).toStrictEqual(timeUntilTexts(wait.months, wait.days));
  expect(controlsMatching('[data-element="dates-modal"] .leaf-shower')).toHaveLength(0);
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

test('opens the details of a date in its place, and goes to the person from there', () => {
  openDates();
  const row = controlMatching('[data-element="dates-body"] [data-date-person="child"]');
  row.fire('click');
  expect(controlOf('dates-modal').hidden).toBe(false);
  expect(row.getAttribute('aria-expanded')).toBe('true');
  row.fire('click');
  expect(row.getAttribute('aria-expanded')).toBe('false');
  expect(controlsMatching('[data-element="dates-body"] [data-go-to-person]')).toHaveLength(0);
  row.fire('click');
  controlMatching('[data-element="dates-body"] [data-go-to-person="child"]').fire('click');
  expect(controlOf('dates-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('child');
});

test('opens the document that proves a date', () => {
  const person = {
    baptism: '05/03/1931',
    factSources: { [LifeFact.BAPTISM]: [sampleDocument.id] },
    isDeceased: true,
  };
  openDates({ family: familyWithPerson('grandfather', person) });
  controlMatching('[data-date="baptism-grandfather"]').fire('click');
  controlMatching(`[data-element="dates-body"] [data-document="${sampleDocument.id}"]`).fire(
    'click',
  );
  expect(controlOf('document').hidden).toBe(false);
});

test('filters the dates and keeps the pressed filter', () => {
  openDates({
    family: familyWithPerson('grandfather', { baptism: '04/03/1931', isDeceased: true }),
  });
  controlOf('dates-filters').fire('click');
  controlMatching('[data-date-kind="baptism"]').fire('click');
  expect(pressedFilters()).toStrictEqual([DateGroup.ANCESTORS, FactKind.BAPTISM]);
  controlMatching('[data-date-kind="baptism"]').fire('click');
  expect(pressedFilters()).toStrictEqual([DateGroup.ANCESTORS]);
  controlMatching(`[data-date-group="${DateGroup.BIRTHDAYS}"]`).fire('click');
  expect(pressedFilters()).toStrictEqual([DateGroup.BIRTHDAYS]);
  expect(controlsMatching('[data-element="dates-body"] .memory')).toHaveLength(1);
});

test('closes with its button, outside the list and with Escape', () => {
  openDates();
  const dialog = controlOf('dates-modal');
  controlOf('dates-body').click();
  expect(dialog.hidden).toBe(false);
  pressPageKey('Enter');
  expect(dialog.hidden).toBe(false);
  expect(closingPresses('dates-modal')).toStrictEqual([true, true, true]);
});
