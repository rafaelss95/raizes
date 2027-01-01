import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { startBackups } from '#source/client/backups/backups-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { failuresTexts } from '#source/client/texts/failures-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const PLACE = 'main-A1.js:1:2';

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  showTreePage(email, store);
  startFailures();
  pageAction('openFailures')();
  await settledAnswers();
}

function refuse(): Promise<Response> {
  return Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 }));
}

function shownText(): string {
  return controlOf('failures-body').textContent;
}

async function storeWithFailure(): Promise<MemoryStore> {
  const store = memoryStore();
  await sendJson(store, 'POST', '/api/site-failures', {
    name: 'TypeError',
    places: PLACE,
    screen: 'book',
  });
  return store;
}

test('lists each failure with its screen and what helps to fix it', async () => {
  await open(await storeWithFailure());
  expect(shownText()).toContain(pageCopy.book);
  expect(shownText()).toContain(failuresTexts.someDevice);
  expect(shownText()).toContain('1 vez');
  expect(shownText()).toContain(PLACE);
});

test('says when nothing broke', async () => {
  await open(memoryStore());
  expect(shownText()).toContain(failuresTexts.empty);
});

test('copies the details for the agent', async () => {
  const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  await open(await storeWithFailure());
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  press({ data: { copy: anyValue } });
  await settledAnswers();
  expect(writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(PLACE));
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(failuresTexts.copied);
  writeText.mockRejectedValue(new DOMException('No permission.', 'NotAllowedError'));
  press({ data: { copy: anyValue } });
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(failuresTexts.copyFailed);
});

test('takes out what was fixed', async () => {
  await open(await storeWithFailure());
  press({ data: { remove: anyValue } });
  await settledAnswers();
  expect(shownText()).toContain(failuresTexts.empty);
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(failuresTexts.removed);
});

test('keeps the list when the answer fails, and tries again', async () => {
  const store = await storeWithFailure();
  await open(store);
  vi.stubGlobal('fetch', refuse);
  press({ data: { remove: anyValue } });
  await settledAnswers();
  expect(controlsLike({ data: { remove: anyValue } })).toHaveLength(1);
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  pageAction('openFailures')();
  await settledAnswers();
  expect(controlsLike({ data: { remove: anyValue } })).toHaveLength(1);
});

test('closes for anyone else', async () => {
  await open(await storeWithFailure(), RELATIVE_EMAIL);
  expect(controlOf('maintenance-modal').hidden).toBe(true);
});

test('turns to the copies and back in the same window', async () => {
  await open(memoryStore());
  startBackups();
  press({ data: { maintenance: 'backups' } });
  await settledAnswers();
  expect(controlOf('failures-body').hidden).toBe(true);
  expect(controlOf('backups-body').hidden).toBe(false);
  expect([...openWindows().keys()]).toStrictEqual([WindowName.BACKUPS]);
  press({ data: { maintenance: 'failures' } });
  await settledAnswers();
  expect(controlOf('backups-body').hidden).toBe(true);
  expect([...openWindows().keys()]).toStrictEqual([WindowName.FAILURES]);
  closeWindow(WindowName.BACKUPS);
  expect(controlOf('maintenance-modal').hidden).toBe(false);
  closeWindow(WindowName.FAILURES);
  expect(controlOf('maintenance-modal').hidden).toBe(true);
});
