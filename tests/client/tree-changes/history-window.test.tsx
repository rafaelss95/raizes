import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { findPerson } from '#source/client/family/family-store';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { doneText, treeChangesTexts, undoLabel } from '#source/client/texts/tree-changes-texts';
import { changeTitle } from '#source/client/texts/tree-news-texts';
import { startHistory } from '#source/client/tree-changes/history-window';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { showTreeScreen } from '#tests/client/tree-changes/fakes/tree-screen';
import { answered } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { birthEdit, childAddition } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const PERSON_TITLE = changeTitle(
  birthEdit,
  sampleFamily.people.find(({ id }) => id === 'grandfather')?.name ?? '',
);
const hypothesis = { hypothesisId: 'gone', kind: 'hypothesis', title: 'A lost clue' };

function bodyText(): string {
  return screen.getByRole('dialog', { name: pageCopy.treeHistory }).textContent;
}

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  showTreeScreen(email, store);
  await answered(startHistory);
  await answered(() => pageAction('openHistory')());
}

async function pressButton(name: string): Promise<void> {
  await answered(() => screen.getByRole('button', { name: new RegExp(`^${name}`, 'u') }).click());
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

afterEach(() => answered(() => closeWindow(WindowName.HISTORY)));

test('tells what changed, from what to what, the newest first', async () => {
  await open(await storeWith(birthEdit, childAddition, hypothesis));
  const text = bodyText();
  expect(text).toContain('Antes: n. 01/02/1930');
  expect(text).toContain('Agora: 1931, Ilha [Certidão]');
  expect(text).toContain('A lost clue');
  expect(text).toContain(ADMINISTRATOR_EMAIL);
  expect(text).toContain(adminBadgeTexts.soleAdministrator);
  expect(text.indexOf(childAddition.person.name)).toBeLessThan(text.indexOf('Antes: n. 01'));
});

test('undoes from the list, and puts it back', async () => {
  await open(await storeWith(birthEdit));
  const undo = screen.getByRole('button', { name: undoLabel(false, PERSON_TITLE) });
  await answered(() => {
    undo.click();
    undo.click();
  });
  expect(treePageActions.showToast).toHaveBeenCalledOnce();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(doneText(true));
  expect(bodyText()).toContain(treeChangesTexts.undone);
  expect(findPerson('grandfather')?.birth).toBeUndefined();
  await pressButton(undoLabel(true, PERSON_TITLE));
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(doneText(false));
  expect(findPerson('grandfather')?.birth).toBe('1931, Ilha');
});

test('opens the person of a change', async () => {
  await open(await storeWith(birthEdit));
  await answered(() => screen.getByRole('button', { name: PERSON_TITLE }).click());
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('grandfather');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('says when nothing changed yet', async () => {
  await open(memoryStore());
  expect(bodyText()).toContain(treeChangesTexts.empty);
});

test('closes for who cannot change the tree', async () => {
  await open(await storeWith(birthEdit), RELATIVE_EMAIL);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('tells about a failure and tries again', async () => {
  const store = await storeWith(birthEdit);
  await open(store);
  vi.stubGlobal('fetch', refuse);
  await pressButton(treeChangesTexts.undo);
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  await answered(() => closeWindow(WindowName.HISTORY));
  await answered(() => pageAction('openHistory')());
  expect(bodyText()).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await pressButton(suggestionsTexts.retry);
  expect(screen.getAllByTestId('history-row')).toHaveLength(1);
});
