import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { startBackups } from '#source/client/backups/backups-window';
import { backupsTexts, restoredText } from '#source/client/texts/backups-texts';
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
import { backupSite } from '#tests/support/backup-site';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const LATE_KEY = 'sugestao:late';
const OFFER_PATTERN = new RegExp(`^${backupsTexts.restore} `, 'u');

function askToRestore(): void {
  settledAtOnce(() => buttonsNamed(OFFER_PATTERN).at(0)?.click());
}

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  serveScreenPage(email, store);
  await settled(startBackups);
  await answered(() => pageAction('openBackups')());
}

afterEach(() => answered(() => closeWindow(WindowName.BACKUPS)));

test('makes a copy, and puts it back only after a question', async () => {
  const { store } = await backupSite();
  await open(store);
  expect(windowText()).toContain(backupsTexts.empty);
  await pressAndWait(backupsTexts.copyNow);
  expect(screenActions.showToast).toHaveBeenLastCalledWith(backupsTexts.copied);
  expect(windowText()).toContain(backupsTexts.kinds.manual);
  await store.put(LATE_KEY, '{}');
  askToRestore();
  expect(buttonsNamed(OFFER_PATTERN)).toHaveLength(0);
  settledAtOnce(() => buttonNamed(backupsTexts.cancel).click());
  expect(buttonsNamed(OFFER_PATTERN)).toHaveLength(1);
  expect(store.entries.has(LATE_KEY)).toBe(true);
  askToRestore();
  await pressAndWait(backupsTexts.restore);
  expect(store.entries.has(LATE_KEY)).toBe(false);
  expect(windowText()).toContain('voltou a ser como era');
  const shownLocation = location;
  const reload = vi.fn<() => void>();
  vi.stubGlobal('location', { reload });
  settledAtOnce(() => buttonNamed(backupsTexts.reload).click());
  expect(reload).toHaveBeenCalledOnce();
  vi.stubGlobal('location', shownLocation);
});

test('shows that it is working, and starts nothing twice', async () => {
  const { store } = await backupSite();
  await open(store);
  settledAtOnce(() => buttonNamed(backupsTexts.copyNow).click());
  expect(buttonNamed(backupsTexts.copying)).toBeDisabled();
  settledAtOnce(() => closeWindow(WindowName.BACKUPS));
  settledAtOnce(() => pageAction('openBackups')());
  expect(buttonNamed(backupsTexts.copying)).toBeDisabled();
  await answered(() => buttonNamed(backupsTexts.copying).click());
  expect(buttonsNamed(OFFER_PATTERN)).toHaveLength(1);
});

test('tells about each failure and tries again', async () => {
  const { store } = await backupSite();
  await open(store);
  await pressAndWait(backupsTexts.copyNow);
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  askToRestore();
  await pressAndWait(backupsTexts.restore);
  expect(screenActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  await answered(() => closeWindow(WindowName.BACKUPS));
  await answered(() => pageAction('openBackups')());
  expect(windowText()).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await pressAndWait(suggestionsTexts.retry);
  expect(buttonsNamed(OFFER_PATTERN)).toHaveLength(1);
});

test('closes for anyone but the owner', async () => {
  const { store } = await backupSite();
  await open(store, RELATIVE_EMAIL);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('says what is left after a restore that stopped', () =>
  expect(restoredText('01/02/2026', 1)).toContain('1 item ainda não voltou'));
