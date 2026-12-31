import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction } from '#source/client/app/page-actions';
import { startBackups } from '#source/client/backups/backups-window';
import { backupsTexts, restoredText } from '#source/client/texts/backups-texts';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { press, showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { backupSite } from '#tests/support/backup-site';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const LATE_KEY = 'sugestao:late';

function bodyText(): string {
  return controlOf('backups-body').textContent;
}

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  showTreePage(email, store);
  startBackups();
  pageAction('openBackups')();
  await settledAnswers();
}

async function pressAndWait(selector: string): Promise<void> {
  press(selector);
  await settledAnswers();
}

test('makes a copy, and puts it back only after a question', async () => {
  const { store } = await backupSite();
  await open(store);
  expect(bodyText()).toContain(backupsTexts.empty);
  await pressAndWait('[data-copy-now]');
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(backupsTexts.copied);
  expect(bodyText()).toContain(backupsTexts.kinds.manual);
  await store.put(LATE_KEY, '{}');
  press('[data-restore]');
  expect(controlsMatching('[data-confirm]')).toHaveLength(1);
  press('[data-cancel]');
  expect(controlsMatching('[data-confirm]')).toHaveLength(0);
  expect(store.entries.has(LATE_KEY)).toBe(true);
  press('[data-restore]');
  await pressAndWait('[data-confirm]');
  expect(store.entries.has(LATE_KEY)).toBe(false);
  expect(bodyText()).toContain('voltou a ser como era');
  const reload = vi.fn<() => void>();
  vi.stubGlobal('location', { reload });
  press('[data-reload]');
  expect(reload).toHaveBeenCalledOnce();
});

test('shows that it is working, and starts nothing twice', async () => {
  const { store } = await backupSite();
  await open(store);
  press('[data-copy-now]');
  expect(bodyText()).toContain(backupsTexts.copying);
  press('[data-copy-now]');
  pageAction('openBackups')();
  expect(bodyText()).toContain(backupsTexts.copying);
  await settledAnswers();
  expect(controlsMatching('[data-restore]')).toHaveLength(1);
});

test('tells about each failure and tries again', async () => {
  const { store } = await backupSite();
  await open(store);
  await pressAndWait('[data-copy-now]');
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  press('[data-restore]');
  await pressAndWait('[data-confirm]');
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  pageAction('openBackups')();
  await settledAnswers();
  expect(bodyText()).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await pressAndWait('[data-retry]');
  expect(controlsMatching('[data-restore]')).toHaveLength(1);
});

test('closes for anyone but the owner', async () => {
  const { store } = await backupSite();
  await open(store, RELATIVE_EMAIL);
  expect(controlOf('backups-modal').hidden).toBe(true);
});

test('says what is left after a restore that stopped', () => {
  expect(restoredText('01/02/2026', 1)).toContain('1 item ainda não voltou');
});
