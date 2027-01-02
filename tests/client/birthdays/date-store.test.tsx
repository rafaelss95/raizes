import type { Mock } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { readToldDates } from '#source/client/birthdays/told-dates';
import { nameWithSurname } from '#source/client/family/names';
import {
  birthdayMessageText,
  birthdaysCopy,
  invalidDayText,
  invalidMonthText,
  toldDateText,
} from '#source/client/texts/birthdays-texts';
import { senderCopy } from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { SuggestionKind, SUGGESTIONS_PATH, wireFields } from '#source/infrastructure/wire-format';
import { openDates } from '#tests/client/family-dates/dates-page';
import { sentBody } from '#tests/client/forms/fakes/stubbed-api';
import { answered, settled } from '#tests/client/windows/screen-page';
import { buttonNamed, pressAndWait } from '#tests/client/windows/served-screen';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const last = { day: 31, month: 12 };
const toldDate = { day: 9, month: 2, year: null };
const { dayLabel, monthLabel, yearLabel } = birthdaysCopy;

function field(name: string): HTMLInputElement {
  return screen.getByLabelText(name);
}

function openedPeople(): ReadonlyArray<string | null> {
  return screen.queryAllByRole('form').map((form) => form.getAttribute('aria-label'));
}

async function openForm(
  stored: Readonly<Record<string, string>> = {},
  family: Family = sceneFamily,
): Promise<Mock<typeof fetch>> {
  for (const [key, text] of Object.entries({ [StorageKey.AUTHOR]: 'Ana', ...stored })) {
    storeText(key, text);
  }
  const request = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', request);
  await openDates(family);
  await pressRow('father');
  return request;
}

async function pressRow(id: string): Promise<void> {
  await settled(() => rowOf(id).click());
}

function rowOf(id: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(nameWithSurname(id), 'u') });
}

async function send(day: string, month: string, year = ''): Promise<void> {
  fireEvent.change(field(dayLabel), { target: { value: day } });
  fireEvent.change(field(monthLabel), { target: { value: month } });
  fireEvent.change(field(yearLabel), { target: { value: year } });
  await answered(() => {
    fireEvent.submit(screen.getByRole('form'));
  });
}

async function sendWithoutAnswer(): Promise<(response: Response) => void> {
  const request = await openForm();
  const { promise, resolve } = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(promise);
  await send('09', '02');
  return resolve;
}

function statusText(): string {
  return within(screen.getByRole('form')).getByRole('status').textContent;
}

function success(): Response {
  return Response.json({ [wireFields.isSuccessful]: true });
}

afterEach(async () => {
  await settled(() => closeWindow(WindowName.DATES));
  vi.useRealTimers();
});

test('opens the form of one person at a time', async () => {
  await openForm();
  expect(openedPeople()).toStrictEqual([nameWithSurname('father')]);
  expect(field(dayLabel)).toHaveFocus();
  await pressRow('mother');
  expect(rowOf('father')).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(openedPeople()).toStrictEqual([nameWithSurname('mother')]));
  await pressRow('mother');
  await waitFor(() => expect(openedPeople()).toStrictEqual([]));
});

test('keeps only digits and goes to the next field', async () => {
  await openForm();
  fireEvent.input(field(dayLabel), { target: { value: '1a' } });
  expect(field(dayLabel)).toHaveValue('1');
  expect(field(dayLabel)).toHaveFocus();
  fireEvent.input(field(dayLabel), { target: { value: '09' } });
  expect(field(monthLabel)).toHaveFocus();
});

test.each([
  { day: '32', label: dayLabel, month: '08', problem: invalidDayText(1, last.day) },
  { day: '09', label: monthLabel, month: '13', problem: invalidMonthText(1, last.month) },
])('points at the field "$label" with a mistake', async ({ day, label, month, problem }) => {
  const request = await openForm();
  await send(day, month);
  expect(statusText()).toBe(problem);
  expect(field(label)).toHaveFocus();
  expect(request).not.toHaveBeenCalled();
});

test('asks for the name of who sends the date', async () => {
  const request = await openForm(
    { [StorageKey.AUTHOR]: '' },
    familyWithPerson('child', { isPlaceholder: true }),
  );
  await send('09', '02');
  expect(statusText()).toBe(birthdaysCopy.senderMissing);
  expect(field(birthdaysCopy.otherSender)).toHaveFocus();
  expect(request).not.toHaveBeenCalled();
});

test('keeps the name of the last message until it is changed', async () => {
  await openForm();
  expect(field(birthdaysCopy.otherSender)).toBeDisabled();
  expect(field(birthdaysCopy.otherSender)).toHaveValue('Ana');
  expect(field(birthdaysCopy.otherSender)).toHaveAccessibleDescription(senderCopy.lockedName);
  await pressAndWait(birthdaysCopy.changeName);
  const sender = screen.getByRole('combobox', { name: birthdaysCopy.senderLabel });
  await waitFor(() => expect(sender).toHaveFocus());
  expect(sender).toHaveTextContent('Ana Clara do Bosque Lago');
  expect(screen.queryByRole('button', { name: birthdaysCopy.changeName })).toBeNull();
  await settled(() => sender.click());
  await settled(() => screen.getByRole('option', { name: senderCopy.otherPerson }).click());
  await waitFor(() => expect(field(birthdaysCopy.otherSender)).toHaveFocus());
});

test('sends the date and shows it on the list', async () => {
  const request = await openForm();
  request.mockResolvedValueOnce(success());
  await send('09', '02', '1970');
  expect(request.mock.calls.map(([path]) => path)).toStrictEqual([SUGGESTIONS_PATH]);
  expect(sentBody(request)).toStrictEqual({
    [wireFields.author]: 'Ana',
    [wireFields.kind]: SuggestionKind.PERSON,
    [wireFields.message]: birthdayMessageText('09/02/1970', true),
    [wireFields.personId]: 'father',
    [wireFields.personName]: 'Beto Lago',
  });
  expect(rowOf('father')).toHaveTextContent(toldDateText({ ...toldDate, year: 1970 }));
  await waitFor(() => expect(openedPeople()).toStrictEqual([]));
  expect(readToldDates().get('father')).toStrictEqual({ ...toldDate, year: 1970 });
});

test('fills the form with the date already told', async () => {
  const request = await openForm({ [StorageKey.BIRTHDAYS]: JSON.stringify({ father: toldDate }) });
  expect(field(dayLabel)).toHaveValue('9');
  expect(field(yearLabel)).toHaveValue('');
  request.mockResolvedValueOnce(success());
  await send('15', '02');
  expect(storedText(StorageKey.BIRTHDAYS)).toBe(
    JSON.stringify({ father: { ...toldDate, day: 15 } }),
  );
});

test.each([
  {
    answer: (): Response =>
      Response.json({ [wireFields.failure]: 'Too many' }, { status: HttpStatus.TOO_MANY_REQUESTS }),
    problem: 'Too many',
  },
  { answer: (): Response => new Response('<html>'), problem: birthdaysCopy.failure },
  {
    answer: (): Response => {
      throw new TypeError('The network is down.');
    },
    problem: birthdaysCopy.connectionFailure,
  },
])('keeps the form after "$problem"', async ({ answer, problem }) => {
  const request = await openForm();
  request.mockImplementationOnce(async () => {
    await Promise.resolve();
    return answer();
  });
  await send('09', '02');
  expect(statusText()).toBe(problem);
  expect(openedPeople()).toStrictEqual([nameWithSurname('father')]);
  expect(buttonNamed(birthdaysCopy.save)).toBeEnabled();
  expect(readToldDates().size).toBe(0);
});

test('sends a date only once while the answer does not come', async () => {
  const request = await openForm();
  request.mockReturnValueOnce(Promise.withResolvers<Response>().promise);
  await send('09', '02');
  expect(buttonNamed(birthdaysCopy.save)).toBeDisabled();
  await send('09', '02');
  expect(request).toHaveBeenCalledOnce();
});

test('keeps an accepted date after the visitor closes its form', async () => {
  const resolve = await sendWithoutAnswer();
  await pressAndWait(pageCopy.cancel);
  await waitFor(() => expect(openedPeople()).toStrictEqual([]));
  await answered(() => resolve(success()));
  expect(readToldDates().get('father')).toStrictEqual(toldDate);
  expect(storedText(StorageKey.AUTHOR)).toBe('Ana');
  expect(rowOf('father')).toHaveTextContent(toldDateText(toldDate));
});

test('shows an accepted date on the list that opened in the meantime', async () => {
  const resolve = await sendWithoutAnswer();
  await settled(() => closeWindow(WindowName.DATES));
  await answered(() => resolve(success()));
  await settled(() => pageAction('openDates')());
  expect(rowOf('father')).toHaveTextContent(toldDateText(toldDate));
  expect(openedPeople()).toStrictEqual([]);
});
