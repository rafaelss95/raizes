import type { Mock } from 'vitest';
import { expect, test, vi } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { readToldDates } from '#source/client/birthdays/told-dates';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import {
  birthdayMessageText,
  birthdaysCopy,
  invalidDayText,
  invalidMonthText,
  toldDateText,
} from '#source/client/texts/birthdays-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { SuggestionKind, SUGGESTIONS_PATH, wireFields } from '#source/infrastructure/wire-format';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { sentBody } from '#tests/client/forms/fakes/stubbed-api';
import { anyValue, holderLike } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { familyWithPerson } from '#tests/support/scene-family';

const ANSWER_IN_MILLISECONDS = 1;
const FOLDING_IN_MILLISECONDS = 300;
const dateForm = { inside: 'dates-body', role: 'form' };
const saveButton = { attributes: { type: 'submit' }, inside: dateForm };
const statusLine = { inside: dateForm, role: 'status' };
const last = { day: 31, month: 12 };
const toldDate = { day: 9, month: 2, year: null };

function openForm(look: WholePageLook = {}): Mock<typeof fetch> {
  const { request } = openWholePage({
    ...look,
    stored: { [StorageKey.AUTHOR]: 'Ana', ...look.stored },
  });
  chooseMenuItem('dates');
  controlLike({ data: { byDate: 'father' } }).fire('click');
  return request;
}

async function send(day: string, month: string, year = ''): Promise<void> {
  for (const [name, value] of Object.entries({ day, month, year })) {
    Object.assign(controlLike({ attributes: { name }, inside: dateForm }), { value });
  }
  controlLike(dateForm).fire('submit');
  await vi.advanceTimersByTimeAsync(ANSWER_IN_MILLISECONDS);
}

async function sendWithoutAnswer(): Promise<(response: Response) => void> {
  const request = openForm({ isMotionReduced: true });
  const { promise, resolve } = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(promise);
  await send('09', '02');
  return resolve;
}

function sentPaths(request: Mock<typeof fetch>): ReadonlyArray<unknown> {
  return request.mock.calls.map(([path]) => path);
}

function openedPeople(): ReadonlyArray<string | undefined> {
  return controlsLike(dateForm).map(({ dataset }) => dataset.person);
}

test('opens the form of one person at a time', () => {
  openForm();
  expect(openedPeople()).toStrictEqual(['father']);
  expect(FakeElement.focused).toBe(controlLike({ attributes: { name: 'day' }, inside: dateForm }));
  vi.advanceTimersByTime(FOLDING_IN_MILLISECONDS);
  expect(controlLike(dateForm).style.overflow).toBeUndefined();
  controlLike({ data: { byDate: 'mother' } }).fire('click');
  expect(controlLike({ data: { byDate: 'father' } }).getAttribute('aria-expanded')).toBe('false');
  vi.advanceTimersByTime(FOLDING_IN_MILLISECONDS);
  expect(openedPeople()).toStrictEqual(['mother']);
  controlLike({ data: { byDate: 'mother' } }).fire('click');
  vi.advanceTimersByTime(FOLDING_IN_MILLISECONDS);
  expect(openedPeople()).toStrictEqual([]);
});

test('cancels at once for who prefers less motion', () => {
  openForm({ isMotionReduced: true });
  controlLike({ data: { cancel: anyValue }, inside: dateForm }).fire('click');
  expect(openedPeople()).toStrictEqual([]);
});

test('keeps only digits and goes to the next field', () => {
  openForm();
  const day = controlLike({ attributes: { name: 'day' }, inside: dateForm });
  Object.assign(day, { value: '1a' });
  day.fire('input');
  expect(day).toHaveProperty('value', '1');
  expect(FakeElement.focused).toBe(day);
  Object.assign(day, { value: '09' });
  day.fire('input');
  expect(FakeElement.focused).toBe(
    controlLike({ attributes: { name: 'month' }, inside: dateForm }),
  );
});

test.each([
  { day: '32', field: 'day', month: '08', problem: invalidDayText(1, last.day) },
  { day: '09', field: 'month', month: '13', problem: invalidMonthText(1, last.month) },
])('points at the field "$field" with a mistake', async ({ day, field, month, problem }) => {
  const request = openForm();
  await send(day, month);
  expect(controlLike(statusLine).textContent).toBe(problem);
  expect(FakeElement.focused).toBe(controlLike({ attributes: { name: field }, inside: dateForm }));
  expect(sentPaths(request)).not.toContain(SUGGESTIONS_PATH);
});

test('asks for the name of who sends the date', async () => {
  const request = openForm({
    family: familyWithPerson('child', { isPlaceholder: true }),
    stored: { [StorageKey.AUTHOR]: '' },
  });
  await send('09', '02');
  expect(controlLike(statusLine).textContent).toBe(birthdaysCopy.senderMissing);
  expect(sentPaths(request)).not.toContain(SUGGESTIONS_PATH);
});

test('sends the date and shows it on the list', async () => {
  const request = openForm();
  request.mockResolvedValueOnce(Response.json({ [wireFields.isSuccessful]: true }));
  await send('09', '02', '1970');
  expect(sentPaths(request).at(-1)).toBe(SUGGESTIONS_PATH);
  expect(sentBody(request)).toStrictEqual({
    [wireFields.author]: 'Ana',
    [wireFields.kind]: SuggestionKind.PERSON,
    [wireFields.message]: birthdayMessageText('09/02/1970', true),
    [wireFields.personId]: 'father',
    [wireFields.personName]: 'Beto Lago',
  });
  expect(controlLike({ data: { byDate: 'father' } }).textContent).toContain(
    toldDateText({ ...toldDate, year: 1970 }),
  );
  vi.advanceTimersByTime(FOLDING_IN_MILLISECONDS);
  expect(openedPeople()).toStrictEqual([]);
  expect(readToldDates().get('father')).toStrictEqual({ ...toldDate, year: 1970 });
});

test('fills the form with the date already told', async () => {
  const request = openForm({
    isMotionReduced: true,
    stored: { [StorageKey.BIRTHDAYS]: JSON.stringify({ father: toldDate }) },
  });
  expect(controlLike({ attributes: { name: 'day' }, inside: dateForm })).toHaveProperty(
    'value',
    '9',
  );
  expect(controlLike({ attributes: { name: 'year' }, inside: dateForm })).toHaveProperty(
    'value',
    '',
  );
  request.mockResolvedValueOnce(Response.json({ [wireFields.isSuccessful]: true }));
  await send('15', '02');
  expect(storedText(StorageKey.BIRTHDAYS)).toBe(
    JSON.stringify({ father: { ...toldDate, day: 15 } }),
  );
  expect(openedPeople()).toStrictEqual([]);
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
  const request = openForm();
  request.mockImplementationOnce(async () => {
    await Promise.resolve();
    return answer();
  });
  await send('09', '02');
  expect(controlLike(statusLine).textContent).toBe(problem);
  expect(openedPeople()).toStrictEqual(['father']);
  expect(controlLike(saveButton)).toHaveProperty('disabled', false);
  expect(readToldDates().size).toBe(0);
});

test('sends a date only once while the answer does not come', async () => {
  const request = openForm();
  const { promise } = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(promise);
  await send('09', '02');
  expect(controlLike(saveButton)).toHaveProperty('disabled', true);
  await send('09', '02');
  expect(sentPaths(request).filter((path) => path === SUGGESTIONS_PATH)).toHaveLength(1);
});

test('keeps an accepted date after the visitor closes its form', async () => {
  const resolve = await sendWithoutAnswer();
  controlLike({ data: { cancel: anyValue }, inside: dateForm }).fire('click');
  resolve(Response.json({ [wireFields.isSuccessful]: true }));
  await vi.advanceTimersByTimeAsync(ANSWER_IN_MILLISECONDS);
  expect(readToldDates().get('father')).toStrictEqual(toldDate);
  expect(storedText(StorageKey.AUTHOR)).toBe('Ana');
  expect(controlLike({ data: { byDate: 'father' } }).textContent).toContain(toldDateText(toldDate));
});

test('keeps an accepted date after the list is written again', async () => {
  const resolve = await sendWithoutAnswer();
  holderLike({ part: 'by-date' }, controlLike(dateForm))?.replaceChildren('');
  resolve(Response.json({ [wireFields.isSuccessful]: true }));
  await vi.advanceTimersByTimeAsync(ANSWER_IN_MILLISECONDS);
  expect(readToldDates().get('father')).toStrictEqual(toldDate);
});

test('shows an accepted date on the list that opened in the meantime', async () => {
  const resolve = await sendWithoutAnswer();
  pageAction('openDates')();
  resolve(Response.json({ [wireFields.isSuccessful]: true }));
  await vi.advanceTimersByTimeAsync(ANSWER_IN_MILLISECONDS);
  expect(controlLike({ data: { byDate: 'father' } }).textContent).toContain(toldDateText(toldDate));
});
