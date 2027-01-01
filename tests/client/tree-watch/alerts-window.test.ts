import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { copy } from '#source/copy';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const TITLE = 'Gil teria 120 anos & mais';
const openDocument = vi.fn<(id: string) => void>();
const alert = {
  foundAt: '2026-03-04T11:00:00.000Z',
  hasLivingPerson: false,
  id: 'long-life-1',
  isSettled: false,
  personIds: ['grandfather'],
  sides: [
    { kind: 'birth', subject: { id: 'grandfather', kind: 'person' }, text: '01/02/1930' },
    { kind: 'still-alive', subject: { id: 'record', kind: 'document' }, text: '' },
  ],
  title: TITLE,
};

function bodyText(): string {
  return controlOf('alerts-body').textContent;
}

async function open(answers: AlertAnswers, email = ADMINISTRATOR_EMAIL): Promise<void> {
  const store: MemoryStore = memoryStore();
  showTreePage(email, store);
  const served = fetch;
  vi.stubGlobal('fetch', (path: string, options: RequestInit) =>
    path.startsWith('/api/tree-alerts')
      ? Promise.resolve(answers(options.body))
      : served(path, options),
  );
  registerPageActions({ openDocument });
  startAlerts();
  pageAction('openAlerts')();
  await settledAnswers();
}

function refusal(): Response {
  return Response.json({ error: copy.text.failure }, { status: 500 });
}

function settling(body: unknown): Response {
  const isSettled = typeof body === 'string' && body.includes('true');
  return Response.json({ alerts: [{ ...alert, isSettled }, { id: 'broken' }] });
}

function undoLast(): void {
  const [, undo] = treePageActions.showNotice.mock.lastCall ?? [];
  undo?.();
}

test('shows the two facts of each warning, and opens the person or the document', async () => {
  await open(settling);
  expect(bodyText()).toContain(TITLE);
  expect(bodyText()).toContain('01/02/1930');
  expect(bodyText()).toContain(treeWatchTexts.withoutDeath);
  expect(controlsLike({ data: { settle: anyValue } })).toHaveLength(1);
  press({ data: { openDocument: anyValue } });
  expect(openDocument).toHaveBeenLastCalledWith('record');
  expect(controlOf('alerts-modal').hidden).toBe(false);
  press({ data: { openPerson: anyValue } });
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('grandfather');
  expect(controlOf('alerts-modal').hidden).toBe(true);
});

test('takes a warning out of the list, and brings it back from the notice', async () => {
  await open(settling);
  press({ data: { settle: anyValue } });
  press({ data: { settle: anyValue } });
  await settledAnswers();
  expect(bodyText()).toContain(treeWatchTexts.empty);
  expect(bodyText()).toContain(treeWatchTexts.settledTitle(1));
  expect(treePageActions.showNotice.mock.lastCall?.at(0)).toBe(treeWatchTexts.settled);
  undoLast();
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(treeWatchTexts.reopened);
  expect(bodyText()).toContain(treeWatchTexts.hint);
});

test('says when nothing looks wrong', async () => {
  await open(() => Response.json({ alerts: [] }));
  expect(bodyText()).toContain(treeWatchTexts.empty);
});

test('closes for who is not an administrator', async () => {
  await open(settling, RELATIVE_EMAIL);
  expect(controlOf('alerts-modal').hidden).toBe(true);
});

test('tells about a failure and tries again', async () => {
  const answer = vi.fn<AlertAnswers>(refusal);
  await open(answer);
  expect(bodyText()).toContain(copy.text.failure);
  answer.mockImplementation(settling);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  expect(bodyText()).toContain(TITLE);
  answer.mockImplementation(refusal);
  press({ data: { settle: anyValue } });
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  expect(bodyText()).toContain(TITLE);
});

type AlertAnswers = (body: unknown) => Response;
