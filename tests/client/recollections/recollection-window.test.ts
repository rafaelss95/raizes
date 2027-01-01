import { beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { watchWindows } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { recollectionTexts } from '#source/client/texts/recollection-texts';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { controlOf, press, showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { memoryStore } from '#tests/support/memory-store';
import { recollectionFamily } from '#tests/support/recollection-family';
import { RELATIVE_EMAIL, storedRecord } from '#tests/support/worker-calls';

const knownMother = { mother: { shortBirth: '19/12' } };
const showToast = vi.fn<(text: string) => void>();

beforeEach(() => {
  vi.clearAllMocks();
});

function bodyText(): string {
  return controlOf('recollection-body').textContent;
}

async function open(): Promise<void> {
  pageAction('openRecollection')();
  await settledAnswers();
}

async function pressMarked(mark: string): Promise<void> {
  press({ data: { [mark]: anyValue } });
  await settledAnswers();
}

async function submit(): Promise<void> {
  controlOf('recollection-form').requestSubmit();
  await settledAnswers();
}

function start(
  changes: Readonly<Record<string, Partial<Person>>> = {},
  linkedId: string | null = 'viewer',
): ReturnType<typeof memoryStore> {
  const store = memoryStore();
  showControlsPage();
  showAddress('');
  setFamily(recollectionFamily(changes));
  viewState.rootId = 'viewer';
  loadStartPerson('site.test', linkedId);
  serveWorker(RELATIVE_EMAIL, store);
  registerPageActions({ showToast });
  watchWindows(vi.fn<() => void>());
  startRecollections();
  return store;
}

test('offers one question over the tree, and rests after a no', async () => {
  start();
  pageAction('offerRecollection')();
  await settledAnswers();
  expect(controlOf('recollection-card').hidden).toBe(false);
  expect(controlOf('recollection-card').textContent).toContain('sua mãe Lia');
  await pressMarked('later');
  expect(controlOf('recollection-card').hidden).toBe(true);
  expect(showToast).toHaveBeenCalledWith(recollectionTexts.laterDone);
  pageAction('offerRecollection')();
  await settledAnswers();
  expect(controlOf('recollection-card').hidden).toBe(true);
});

test('offers nothing to an e-mail without a person', async () => {
  start({}, null);
  pageAction('offerRecollection')();
  await settledAnswers();
  expect(controlOf('recollection-card').hidden).toBe(true);
  await open();
  expect(bodyText()).toContain(recollectionTexts.emptyTitle);
});

test('sends each parent as a suggestion of its own', async () => {
  const store = start(knownMother);
  await open();
  await submit();
  expect(controlOf('recollection-status').textContent).toBe(recollectionTexts.emptyAnswer);
  controlOf('recollection-mother').value = 'Rosa';
  controlOf('recollection-father').value = 'Ivo';
  await submit();
  expect(bodyText()).toContain('Mãe: Rosa');
  expect(storedRecord(store, 'Rosa')).toMatchObject({
    autor: 'Nina Lago',
    lembrancaId: 'parents:grandfather',
    pessoaId: 'grandfather',
  });
  expect(storedRecord(store, 'Ivo')).toMatchObject({ lembrancaId: 'parents:grandfather' });
  await pressMarked('another');
  expect(bodyText()).toContain('sua avó Eva');
});

test('never asks again what the person does not know', async () => {
  start(knownMother);
  await open();
  expect(bodyText()).toContain('seu avô Davi');
  await pressMarked('unknown');
  expect(bodyText()).toContain(recollectionTexts.unknownHint);
  await open();
  expect(bodyText()).not.toContain('seu avô Davi');
});

test('answers with one touch', async () => {
  const parents = { father: 'elder', mother: 'elder' };
  const store = start({ ...knownMother, grandfather: parents, grandmother: parents });
  await open();
  await pressMarked('unknown');
  await pressMarked('another');
  await pressMarked('unknown');
  await pressMarked('another');
  await pressMarked('choice');
  expect(bodyText()).toContain(recollectionTexts.thanksForToday);
  expect(storedRecord(store, 'lembrancaId')).toMatchObject({ pessoaId: 'grandfather' });
});

test('checks the date of a birthday', async () => {
  const store = start();
  await open();
  controlOf('recollection-day').value = '40';
  controlOf('recollection-month').value = '12';
  await submit();
  expect(controlOf('recollection-status').textContent).not.toBe('');
  controlOf('recollection-day').value = '19';
  await submit();
  expect(storedRecord(store, '19/12')).toMatchObject({ lembrancaId: 'birthday:mother' });
});

test('says what failed and keeps the question', async () => {
  start();
  await open();
  const failure = { error: copy.text.failure };
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json(failure, { status: HttpStatus.FAILURE })),
  );
  await pressMarked('unknown');
  expect(controlOf('recollection-status').textContent).toBe(copy.text.failure);
  controlOf('recollection-day').value = '19';
  controlOf('recollection-month').value = '12';
  await submit();
  expect(controlOf('recollection-status').textContent).toBe(copy.text.failure);
  await open();
  expect(bodyText()).toContain(copy.text.failure);
});
