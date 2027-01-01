import { expect, test, vi } from 'vitest';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction } from '#source/client/app/page-actions';
import { startBackups } from '#source/client/backups/backups-window';
import { backupsTexts, restoredText } from '#source/client/texts/backups-texts';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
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

async function pressAndWait(look: ElementLook): Promise<void> {
  press(look);
  await settledAnswers();
}

test('makes a copy, and puts it back only after a question', async () => {
  const { store } = await backupSite();
  await open(store);
  expect(bodyText()).toContain(backupsTexts.empty);
  await pressAndWait({ data: { copyNow: anyValue } });
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(backupsTexts.copied);
  expect(bodyText()).toContain(backupsTexts.kinds.manual);
  await store.put(LATE_KEY, '{}');
  press({ data: { restore: anyValue } });
  expect(controlsLike({ data: { confirm: anyValue } })).toHaveLength(1);
  press({ data: { cancel: anyValue } });
  expect(controlsLike({ data: { confirm: anyValue } })).toHaveLength(0);
  expect(store.entries.has(LATE_KEY)).toBe(true);
  press({ data: { restore: anyValue } });
  await pressAndWait({ data: { confirm: anyValue } });
  expect(store.entries.has(LATE_KEY)).toBe(false);
  expect(bodyText()).toContain('voltou a ser como era');
  const reload = vi.fn<() => void>();
  vi.stubGlobal('location', { reload });
  press({ data: { reload: anyValue } });
  expect(reload).toHaveBeenCalledOnce();
});

test('shows that it is working, and starts nothing twice', async () => {
  const { store } = await backupSite();
  await open(store);
  press({ data: { copyNow: anyValue } });
  expect(bodyText()).toContain(backupsTexts.copying);
  press({ data: { copyNow: anyValue } });
  pageAction('openBackups')();
  expect(bodyText()).toContain(backupsTexts.copying);
  await settledAnswers();
  expect(controlsLike({ data: { restore: anyValue } })).toHaveLength(1);
});

test('tells about each failure and tries again', async () => {
  const { store } = await backupSite();
  await open(store);
  await pressAndWait({ data: { copyNow: anyValue } });
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  press({ data: { restore: anyValue } });
  await pressAndWait({ data: { confirm: anyValue } });
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  pageAction('openBackups')();
  await settledAnswers();
  expect(bodyText()).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await pressAndWait({ data: { retry: anyValue } });
  expect(controlsLike({ data: { restore: anyValue } })).toHaveLength(1);
});

test('closes for anyone but the owner', async () => {
  const { store } = await backupSite();
  await open(store, RELATIVE_EMAIL);
  expect(controlOf('maintenance-modal').hidden).toBe(true);
});

test('says what is left after a restore that stopped', () => {
  expect(restoredText('01/02/2026', 1)).toContain('1 item ainda não voltou');
});
