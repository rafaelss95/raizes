import { expect, test } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { StorageKey } from '#source/client/app/browser-storage';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { menuState } from '#source/client/controls/menu-state';
import { dayKey } from '#source/client/family-dates/dates-window';
import { DateGroup } from '#source/client/family-dates/family-dates';
import { LifeFact } from '#source/client/family/family-types';
import { forgetShower, leafShower } from '#source/client/motion/falling-leaves';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  birthdaysCopy,
  monthTitleText,
  timeUntilTexts,
  todayCountText,
  todayTitleText,
} from '#source/client/texts/birthdays-texts';
import { kindNames } from '#source/client/texts/dates-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/window-presses';
import { anyValue, elementsLike } from '#tests/client/scenes/fakes/element-look';
import { familyWithPerson, sampleDocument } from '#tests/support/scene-family';

const familyWithBirthdayToday = familyWithPerson('father', { shortBirth: 'n. 04/03/1970' });
const TODAY = '2026-03-04';
const today = { day: 4, month: 3, nextYear: 2027 };
const BIRTH_MONTH = 2;
const DEATH_MONTH = 4;
const wait = { days: 2, months: 1 };

function openDates(look: WholePageLook = {}): void {
  forgetShower();
  openWholePage(look);
  chooseMenuItem('dates');
}

function pressedFilters(): ReadonlyArray<string | undefined> {
  return controlsLike({ inside: 'dates-groups', role: 'button' }).flatMap((button) =>
    button.getAttribute('aria-pressed') === 'true' ? [button.dataset.dateGroup] : [],
  );
}

test('lists the birthdays from today on', () => {
  openDates({ family: familyWithBirthdayToday });
  const headings = controlsLike({ inside: 'dates-body', role: 'heading' }).map(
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
  expect(leafShower.current()?.leaves).not.toHaveLength(0);
});

test('counts how long until a birthday this year', () => {
  openDates({ family: familyWithPerson('father', { shortBirth: 'n. 05/03/1970' }) });
  expect(controlLike({ data: { datePerson: 'father' } }).textContent).toContain(
    birthdaysCopy.tomorrow,
  );
  openDates({
    family: familyWithPerson('father', { shortBirth: 'n. 06/04/1970' }),
    isMotionReduced: true,
  });
  const row = controlLike({ data: { datePerson: 'father' } });
  const times = elementsLike({ inside: { part: 'remaining-time' }, tag: 'span' }, row).map(
    ({ textContent }) => textContent,
  );
  expect(times).toStrictEqual(timeUntilTexts(wait.months, wait.days));
  expect(leafShower.current()).toBeNull();
});

test('announces a birthday of today once a day', () => {
  openWholePage({ family: familyWithBirthdayToday });
  expect(menuState.current().todayNote).toBe(todayCountText(1));
  expect(menuState.current().hasNews).toBe(true);
  openWholePage({ family: familyWithBirthdayToday, stored: { [StorageKey.MENU]: TODAY } });
  expect(menuState.current().hasNews).toBe(false);
  openWholePage();
  expect(menuState.current().todayNote).toBe('');
});

test('writes the key of a day', () => expect(dayKey(new Date(`${TODAY}T23:59`))).toBe(TODAY));

test('opens the details of a date in its place, and goes to the person from there', () => {
  openDates();
  const row = controlLike({ data: { datePerson: 'child' }, inside: 'dates-body' });
  row.fire('click');
  expect(controlOf('dates-modal').hidden).toBe(false);
  expect(row.getAttribute('aria-expanded')).toBe('true');
  row.fire('click');
  expect(row.getAttribute('aria-expanded')).toBe('false');
  expect(controlsLike({ data: { goToPerson: anyValue }, inside: 'dates-body' })).toHaveLength(0);
  row.fire('click');
  controlLike({ data: { goToPerson: 'child' }, inside: 'dates-body' }).fire('click');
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
  controlLike({ data: { date: 'baptism-grandfather' } }).fire('click');
  controlLike({ data: { document: sampleDocument.id }, inside: 'dates-body' }).fire('click');
  expect(openWindows().has(WindowName.DOCUMENT)).toBe(true);
});

test('filters the dates and keeps the pressed filter', () => {
  openDates({
    family: familyWithPerson('grandfather', { baptism: '04/03/1931', isDeceased: true }),
  });
  controlOf('dates-groups').fire('click');
  press({ data: { element: 'date-kind-button' } });
  press({ inside: { data: { option: FactKind.BAPTISM } }, part: 'only' });
  expect(pressedFilters()).toStrictEqual([DateGroup.ANCESTORS]);
  expect(controlOf('date-kind-text').textContent).toBe(kindNames[FactKind.BAPTISM]);
  controlLike({ data: { dateGroup: DateGroup.BIRTHDAYS } }).fire('click');
  expect(pressedFilters()).toStrictEqual([DateGroup.BIRTHDAYS]);
  expect(controlsLike({ inside: 'dates-body', part: 'memory' })).toHaveLength(1);
});

test('closes with its button, outside the list and with Escape', () => {
  openDates();
  const windowElement = controlOf('dates-modal');
  controlOf('dates-body').click();
  expect(windowElement.hidden).toBe(false);
  pressPageKey('Enter');
  expect(windowElement.hidden).toBe(false);
  expect(closingPresses('dates-modal')).toStrictEqual([true, true, true]);
});
