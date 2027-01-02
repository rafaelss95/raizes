import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { startBackups } from '#source/client/backups/backups-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { failuresTexts } from '#source/client/texts/failures-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settled, settledAtOnce } from '#tests/client/windows/screen-page';
import {
  answered,
  buttonNamed,
  buttonsNamed,
  pressAndWait,
  screenActions,
  serveScreenPage,
  windowText,
} from '#tests/client/windows/served-screen';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const PLACE = 'main-A1.js:1:2';
const REMOVE_PATTERN = new RegExp(`^${failuresTexts.remove}`, 'u');

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  serveScreenPage(email, store);
  await settled(startFailures);
  await answered(() => pageAction('openFailures')());
}

function refuse(): Promise<Response> {
  return Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 }));
}

function removeFirst(): void {
  buttonsNamed(REMOVE_PATTERN).at(0)?.click();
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

afterEach(async () => {
  await answered(() => closeWindow(WindowName.FAILURES));
  await answered(() => closeWindow(WindowName.BACKUPS));
});

test('lists each failure with its screen and what helps to fix it', async () => {
  await open(await storeWithFailure());
  expect(windowText()).toContain(pageCopy.book);
  expect(windowText()).toContain(failuresTexts.someDevice);
  expect(windowText()).toContain('1 vez');
  expect(windowText()).toContain(PLACE);
});

test('says when nothing broke', async () => {
  await open(memoryStore());
  expect(windowText()).toContain(failuresTexts.empty);
});

test('copies the details for the agent', async () => {
  const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  await open(await storeWithFailure());
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  await pressAndWait(failuresTexts.copy);
  expect(writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(PLACE));
  expect(screenActions.showToast).toHaveBeenLastCalledWith(failuresTexts.copied);
  writeText.mockRejectedValue(new DOMException('No permission.', 'NotAllowedError'));
  await pressAndWait(failuresTexts.copy);
  expect(screenActions.showToast).toHaveBeenLastCalledWith(failuresTexts.copyFailed);
});

test('takes out what was fixed', async () => {
  await open(await storeWithFailure());
  settledAtOnce(removeFirst);
  expect(buttonsNamed(REMOVE_PATTERN).at(0)).toBeDisabled();
  await answered(removeFirst);
  expect(windowText()).toContain(failuresTexts.empty);
  expect(screenActions.showToast).toHaveBeenCalledExactlyOnceWith(failuresTexts.removed);
});

test('keeps the list when the answer fails, and tries again', async () => {
  const store = await storeWithFailure();
  await open(store);
  const served = fetch;
  vi.stubGlobal('fetch', refuse);
  await answered(removeFirst);
  expect(buttonsNamed(REMOVE_PATTERN).at(0)).toBeEnabled();
  expect(screenActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  await answered(() => closeWindow(WindowName.FAILURES));
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(served).mockImplementationOnce(served).mockImplementationOnce(refuse),
  );
  await answered(() => pageAction('openFailures')());
  expect(windowText()).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await pressAndWait(suggestionsTexts.retry);
  expect(buttonsNamed(REMOVE_PATTERN)).toHaveLength(1);
});

test('closes for anyone else', async () => {
  await open(await storeWithFailure(), RELATIVE_EMAIL);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('turns to the copies and back in the same window', async () => {
  await open(memoryStore());
  await settled(startBackups);
  await pressAndWait(pageCopy.copies);
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(buttonNamed(pageCopy.copies)).toHaveAttribute('aria-pressed', 'true');
  expect([...openWindows().keys()]).toStrictEqual([WindowName.BACKUPS]);
  await pressAndWait(pageCopy.copies);
  await pressAndWait(pageCopy.failures);
  expect([...openWindows().keys()]).toStrictEqual([WindowName.FAILURES]);
  await answered(() => closeWindow(WindowName.BACKUPS));
  expect(screen.getByRole('dialog')).toHaveAccessibleName(pageCopy.maintenance);
  await answered(() => closeWindow(WindowName.FAILURES));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
