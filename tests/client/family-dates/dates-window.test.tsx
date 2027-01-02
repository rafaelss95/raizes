import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { DateGroup } from '#source/client/family-dates/family-dates';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  birthdaysCopy,
  monthTitleText,
  timeUntilTexts,
  todayTitleText,
} from '#source/client/texts/birthdays-texts';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { dateDetailsTexts } from '#source/client/texts/date-sentences-texts';
import { absenceText, datesCopy, groupNames, kindNames } from '#source/client/texts/dates-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  datesActions,
  datesOn,
  familyWithBirthdayToday,
  openDates,
} from '#tests/client/family-dates/dates-page';
import { settled } from '#tests/client/windows/screen-page';
import { buttonNamed, pressAndWait, windowText } from '#tests/client/windows/served-screen';
import { familyWithPerson, sampleDocument } from '#tests/support/scene-family';

const today = { day: 4, month: 3, nextYear: 2027 };
const BIRTH_MONTH = 2;
const DEATH_MONTH = 4;
const LEAF_COUNT = 42;
const SOURCE_PAGE = 'https://example.test/book';
const wait = { days: 2, months: 1 };
const baptized = { baptism: '04/03/1931', baptismProof: Proof.ORIGINAL, isDeceased: true };

async function pressDate(personId: string): Promise<HTMLElement> {
  const [date] = datesOn(personId);
  await settled(() => date?.click());
  return date ?? document.body;
}

function pressedGroups(): ReadonlyArray<string> {
  return within(screen.getByRole('dialog'))
    .getAllByRole('button', { pressed: true })
    .map(({ textContent }) => textContent);
}

beforeEach(() => {
  for (const action of Object.values(datesActions)) {
    action.mockClear();
  }
});

afterEach(async () => {
  await settled(() => closeWindow(WindowName.DATES));
  vi.useRealTimers();
});

test('lists the birthdays from today on', async () => {
  await openDates(familyWithBirthdayToday);
  const headings = screen
    .getAllByRole('heading', { level: 3 })
    .map(({ textContent }) => textContent);
  expect(headings).toStrictEqual([
    todayTitleText(today.day, today.month),
    monthTitleText(DEATH_MONTH, null),
    monthTitleText(BIRTH_MONTH, today.nextYear),
    monthTitleText(today.month, today.nextYear),
    birthdaysCopy.withoutDate,
  ]);
  expect(windowText()).toContain('faz 56 anos hoje');
  expect(screen.getByTestId('leaf-shower').children).toHaveLength(LEAF_COUNT);
});

test('counts how long until a birthday this year, without leaves', async () => {
  await openDates(familyWithPerson('father', { shortBirth: 'n. 06/04/1970' }));
  const [row = document.body] = datesOn('father');
  expect(within(row).getByTestId('remaining-time')).toHaveTextContent(
    timeUntilTexts(wait.months, wait.days).join(' '),
  );
  expect(screen.queryByTestId('leaf-shower')).toBeNull();
});

test('writes tomorrow for a birthday one day away', async () => {
  await openDates(familyWithPerson('father', { shortBirth: 'n. 05/03/1970' }));
  expect(datesOn('father').at(0)).toHaveTextContent(birthdaysCopy.tomorrow);
});

test('opens the details of a date in its place, and goes to the person from there', async () => {
  await openDates(familyWithPerson('child', {}));
  const date = await pressDate('child');
  expect(date).toHaveAttribute('aria-expanded', 'true');
  await pressDate('child');
  expect(date).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByTestId('date-details')).toBeNull();
  await pressDate('child');
  expect(buttonNamed(dateDetailsTexts.openPerson)).toHaveAttribute('data-menu-target', 'child');
  await pressAndWait(dateDetailsTexts.openPerson);
  expect(openWindows().has(WindowName.DATES)).toBe(false);
  expect(datesActions.openPerson).toHaveBeenCalledExactlyOnceWith('child');
});

test('opens what proves a date and leaves out an unknown source', async () => {
  await openDates(
    familyWithPerson('grandfather', {
      ...baptized,
      baptism: '05/03/1931',
      factSources: { [LifeFact.BAPTISM]: [sampleDocument.id, SOURCE_PAGE, 'unknown'] },
    }),
  );
  await pressDate('grandfather');
  const details = within(screen.getByTestId('date-details'));
  expect(details.getByText(dateDetailsTexts.documents)).toBeInTheDocument();
  expect(details.getByRole('link')).toHaveAttribute('href', SOURCE_PAGE);
  await settled(() => details.getByTestId('source-link').click());
  expect(datesActions.openDocument).toHaveBeenCalledExactlyOnceWith(sampleDocument.id);
});

test('filters the dates and keeps the pressed filter', async () => {
  await openDates(familyWithPerson('grandfather', baptized));
  expect(pressedGroups()).toStrictEqual([groupNames[DateGroup.ALL]]);
  await pressAndWait(groupNames[DateGroup.ANCESTORS]);
  expect(windowText()).not.toContain(birthdaysCopy.withoutDate);
  await settled(() => screen.getByRole('combobox', { name: datesCopy.kindsLabel }).click());
  const option = screen.getByRole('option', { name: new RegExp(kindNames[FactKind.BAPTISM], 'u') });
  await settled(() => within(option).getByText(controlsCopy.onlyThis).click());
  expect(pressedGroups()).toStrictEqual([groupNames[DateGroup.ANCESTORS]]);
  expect(screen.getByRole('combobox', { name: datesCopy.kindsLabel })).toHaveTextContent(
    kindNames[FactKind.BAPTISM],
  );
  expect(screen.getAllByTestId('date-card')).toHaveLength(1);
  await pressAndWait(groupNames[DateGroup.BIRTHDAYS]);
  expect(pressedGroups()).toStrictEqual([groupNames[DateGroup.BIRTHDAYS]]);
});

test('offers the kind of date only where there is more than one kind', async () => {
  await openDates(familyWithPerson('grandfather', baptized));
  const kinds = { name: datesCopy.kindsLabel };
  expect(screen.getByRole('combobox', kinds)).toBeVisible();
  await pressAndWait(groupNames[DateGroup.BIRTHDAYS]);
  expect(screen.queryByRole('combobox', kinds)).toBeNull();
  await pressAndWait(groupNames[DateGroup.ANCESTORS]);
  expect(screen.getByRole('combobox', kinds)).toBeVisible();
});

test('shows the next date once on a day without any', async () => {
  await openDates(familyWithPerson('grandfather', { ...baptized, baptism: '06/03/1931' }));
  await pressAndWait(groupNames[DateGroup.ANCESTORS]);
  expect(windowText()).toContain(absenceText(DateGroup.ANCESTORS, null));
  expect(windowText()).toContain(datesCopy.nextOne);
  expect(screen.getAllByTestId('date-card')).toHaveLength(1);
  expect(screen.queryAllByTestId('date-portrait')).toHaveLength(0);
});

test('marks a probable date and writes a couple with both letters', async () => {
  const wedding = { isDeceased: true, marriage: '10/05/1955' };
  await openDates(familyWithPerson('grandfather', wedding));
  const row = screen.getByRole('button', { name: /Se casaram/u });
  expect(row).toHaveAttribute('data-ring', 'dashed');
  expect(within(row).getByTestId('avatar')).toHaveTextContent(/^\w \w$/u);
});

test('goes to the timeline and to the calendar', async () => {
  await openDates(familyWithBirthdayToday);
  await pressAndWait(pageCopy.timelineOpener);
  await pressAndWait(pageCopy.addCalendar);
  expect(datesActions.openTimeline).toHaveBeenCalledOnce();
  expect(datesActions.openCalendar).toHaveBeenCalledOnce();
});

test('offers no calendar to a guest', async () => {
  document.documentElement.dataset.access = 'guest';
  await openDates(familyWithBirthdayToday);
  delete document.documentElement.dataset.access;
  expect(screen.queryByRole('button', { name: pageCopy.addCalendar })).toBeNull();
});
