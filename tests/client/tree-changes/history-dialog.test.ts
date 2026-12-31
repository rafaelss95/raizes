import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction } from '#source/client/app/page-actions';
import { findPerson } from '#source/client/family/family-store';
import { doneText, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { startHistory } from '#source/client/tree-changes/history-dialog';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { press, showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { memoryStore } from '#tests/support/memory-store';
import { birthEdit, childAddition } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const FIRST_ID = '00000001';
const hypothesis = { hypothesisId: 'gone', kind: 'hypothesis', title: 'A lost clue' };

function bodyText(): string {
  return controlOf('history-body').textContent;
}

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  showTreePage(email, store);
  startHistory();
  pageAction('openHistory')();
  await settledAnswers();
}

function refuse(): Promise<Response> {
  return Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 }));
}

async function storeWith(...changes: ReadonlyArray<object>): Promise<MemoryStore> {
  const store = memoryStore();
  for (const [index, change] of changes.entries()) {
    await sendJson(store, 'POST', '/api/tree-changes', {
      change,
      email: ADMINISTRATOR_EMAIL,
      id: `0000000${String(index + 1)}`,
      suggestionId: '',
    });
  }
  return store;
}

test('tells what changed, from what to what, the newest first', async () => {
  await open(await storeWith(birthEdit, childAddition, hypothesis));
  const text = bodyText();
  expect(text).toContain('Antes: n. 01/02/1930');
  expect(text).toContain('Agora: 1931, Ilha [Certidão]');
  expect(text).toContain('A lost clue');
  expect(text).toContain(ADMINISTRATOR_EMAIL);
  expect(text.indexOf(childAddition.person.name)).toBeLessThan(text.indexOf('Antes: n. 01'));
});

test('undoes from the list, and puts it back', async () => {
  await open(await storeWith(birthEdit));
  press({ data: { change: FIRST_ID } });
  press({ data: { change: FIRST_ID } });
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(doneText(true));
  expect(bodyText()).toContain(treeChangesTexts.undone);
  expect(findPerson('grandfather')?.birth).toBeUndefined();
  press({ data: { change: FIRST_ID } });
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(doneText(false));
  expect(findPerson('grandfather')?.birth).toBe('1931, Ilha');
});

test('opens the person of a change', async () => {
  await open(await storeWith(birthEdit));
  press({ data: { openPerson: anyValue } });
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('grandfather');
  expect(controlOf('history-modal').hidden).toBe(true);
});

test('says when nothing changed yet', async () => {
  await open(memoryStore());
  expect(bodyText()).toContain(treeChangesTexts.empty);
});

test('closes for who cannot change the tree', async () => {
  await open(await storeWith(birthEdit), RELATIVE_EMAIL);
  expect(controlOf('history-modal').hidden).toBe(true);
});

test('tells about a failure and tries again', async () => {
  const store = await storeWith(birthEdit);
  await open(store);
  vi.stubGlobal('fetch', refuse);
  press({ data: { change: anyValue } });
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  pageAction('openHistory')();
  await settledAnswers();
  expect(bodyText()).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  expect(controlsLike({ data: { change: anyValue } })).toHaveLength(1);
});
