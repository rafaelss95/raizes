import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { closeWindow, watchWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot } from '#source/client/app/react-root';
import { loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';
import { recollectionTexts } from '#source/client/texts/recollection-texts';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { answered, settled, showScreenPage } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { recollectionFamily } from '#tests/support/recollection-family';
import { RELATIVE_EMAIL, storedRecord } from '#tests/support/worker-calls';

const knownMother = { mother: { shortBirth: '19/12' } };
const showToast = vi.fn<(text: string) => void>();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => answered(() => closeWindow(WindowName.RECOLLECTION)));

function card(): HTMLElement | null {
  return screen.queryByRole('complementary', { name: recollectionTexts.title });
}

function shownWindow(): HTMLElement {
  return screen.getByRole('dialog', { name: recollectionTexts.title });
}

function status(): HTMLElement {
  return screen.getByTestId('status');
}

async function offer(): Promise<void> {
  await answered(() => pageAction('offerRecollection')());
}

async function press(name: string): Promise<void> {
  await answered(() => screen.getByRole('button', { name }).click());
}

function write(label: string, value: string): void {
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } });
}

async function open(): Promise<void> {
  await answered(() => pageAction('openRecollection')());
}

async function start(
  changes: Readonly<Record<string, Partial<Person>>> = {},
  linkedId: string | null = 'viewer',
): Promise<ReturnType<typeof memoryStore>> {
  const store = memoryStore();
  showScreenPage();
  const place = elementOf('recollection-card', HTMLElement);
  onTestFinished(() => settled(() => leaveRoot(place)));
  showAddress('');
  setFamily(recollectionFamily(changes));
  viewState.rootId = 'viewer';
  loadStartPerson('site.test', linkedId);
  serveWorker(RELATIVE_EMAIL, store);
  registerPageActions({ showToast });
  watchWindows(vi.fn<() => void>());
  await answered(startRecollections);
  return store;
}

test('offers one question over the tree, and rests after a no', async () => {
  await start();
  await offer();
  expect(card()).toHaveTextContent('sua mãe Lia');
  await press(recollectionTexts.later);
  expect(card()).toBeNull();
  expect(showToast).toHaveBeenCalledWith(recollectionTexts.laterDone);
  await offer();
  expect(card()).toBeNull();
});

test('offers nothing to an e-mail without a person', async () => {
  await start({}, null);
  await offer();
  expect(card()).toBeNull();
  await open();
  expect(shownWindow()).toHaveTextContent(recollectionTexts.emptyTitle);
});

test('sends each parent as a suggestion of its own', async () => {
  const store = await start(knownMother);
  await open();
  await press(recollectionTexts.send);
  expect(status()).toHaveTextContent(recollectionTexts.emptyAnswer);
  write(recollectionTexts.mother, 'Rosa');
  write(recollectionTexts.father, 'Ivo');
  await press(recollectionTexts.send);
  expect(shownWindow()).toHaveTextContent('Mãe: Rosa');
  expect(storedRecord(store, 'Rosa')).toMatchObject({
    autor: 'Nina Lago',
    lembrancaId: 'parents:grandfather',
    pessoaId: 'grandfather',
  });
  expect(storedRecord(store, 'Ivo')).toMatchObject({ lembrancaId: 'parents:grandfather' });
  await press(recollectionTexts.another);
  expect(shownWindow()).toHaveTextContent('sua avó Eva');
});

test('never asks again what the person does not know', async () => {
  await start(knownMother);
  await open();
  expect(shownWindow()).toHaveTextContent('seu avô Davi');
  await press(recollectionTexts.unknown);
  expect(shownWindow()).toHaveTextContent(recollectionTexts.unknownHint);
  await answered(() => closeWindow(WindowName.RECOLLECTION));
  await open();
  expect(shownWindow()).not.toHaveTextContent('seu avô Davi');
});

test('answers with one touch', async () => {
  const parents = { father: 'elder', mother: 'elder' };
  const store = await start({ ...knownMother, grandfather: parents, grandmother: parents });
  await open();
  await press(recollectionTexts.unknown);
  await press(recollectionTexts.another);
  await press(recollectionTexts.unknown);
  await press(recollectionTexts.another);
  const [choice] = screen.getAllByRole('button', { name: /(?:Anos|Porto)/u });
  await answered(() => choice?.click());
  expect(shownWindow()).toHaveTextContent(recollectionTexts.thanksForToday);
  expect(storedRecord(store, 'lembrancaId')).toMatchObject({ pessoaId: 'grandfather' });
});

test('checks the date of a birthday', async () => {
  const store = await start();
  await open();
  write(birthdaysCopy.dayLabel, '40');
  write(birthdaysCopy.monthLabel, '12');
  await press(recollectionTexts.send);
  expect(status()).not.toBeEmptyDOMElement();
  expect(status()).toHaveClass('error');
  write(birthdaysCopy.dayLabel, '19');
  await press(recollectionTexts.send);
  expect(storedRecord(store, '19/12')).toMatchObject({ lembrancaId: 'birthday:mother' });
});

test('says what failed and keeps the question', async () => {
  await start();
  await open();
  const failure = { error: copy.text.failure };
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json(failure, { status: HttpStatus.FAILURE })),
  );
  await press(recollectionTexts.unknown);
  expect(status()).toHaveTextContent(copy.text.failure);
  write(birthdaysCopy.dayLabel, '19');
  write(birthdaysCopy.monthLabel, '12');
  await press(recollectionTexts.send);
  expect(status()).toHaveTextContent(copy.text.failure);
  await answered(() => closeWindow(WindowName.RECOLLECTION));
  await open();
  expect(shownWindow()).toHaveTextContent(copy.text.failure);
});

test('opens the question of the card, and the card leaves', async () => {
  await start();
  await offer();
  await press(recollectionTexts.answer);
  expect(card()).toBeNull();
  expect(shownWindow()).toHaveTextContent('sua mãe Lia');
  await press(recollectionTexts.later);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(showToast).toHaveBeenCalledWith(recollectionTexts.laterDone);
});

test('puts the birthday flower on the face in the card and in the window', async () => {
  vi.useFakeTimers({ now: new Date('2027-05-10T12:00'), toFake: ['Date'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  await start({ mother: { place: '', shortBirth: 'n. 10/05/1960' } });
  await offer();
  expect(within(screen.getByTestId('avatar')).getByTestId('flower')).toBeInTheDocument();
  await press(recollectionTexts.answer);
  expect(card()).toBeNull();
  expect(within(screen.getByTestId('avatar')).getByTestId('flower')).toBeInTheDocument();
});
