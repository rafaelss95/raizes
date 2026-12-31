import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { copy } from '#source/copy';
import worker from '#source/infrastructure/worker';
import { backupSite } from '#tests/support/backup-site';
import { mailEnvironment } from '#tests/support/mail-environment';
import {
  letterRecipients,
  letterTexts,
  mailServer,
  restartMailServer,
} from '#tests/support/mail-server';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  listAt,
  RELATIVE_EMAIL,
} from '#tests/support/worker-calls';

const FIRST_RUN = '2026-05-06T06:00:00.000Z';
const LAST_RUN = '2026-05-06T12:00:00.000Z';
const NEXT_DAY = '2026-05-07T14:00:00.000Z';
const TODAY_COPY = 'copies/2026-05-06.json';

beforeEach(() => {
  restartMailServer();
  vi.useFakeTimers({ now: Date.parse(FIRST_RUN), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function backupNews(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<number> {
  const { body } = await callWorker(store, 'GET', '/api/notifications', { email });
  return listAt(body, 'notifications').length;
}

function run(store: MemoryStore, moment: string): Promise<void> {
  vi.setSystemTime(Date.parse(moment));
  return worker.scheduled(
    { scheduledTime: Date.parse(moment) },
    mailEnvironment(store, RELATIVE_EMAIL),
  );
}

test('makes one copy a day, and tells nobody', async () => {
  const { bucket, store } = await backupSite();
  await run(store, FIRST_RUN);
  const first = bucket.files.get(TODAY_COPY);
  await run(store, LAST_RUN);
  expect(first).toBeDefined();
  expect(bucket.files.get(TODAY_COPY)).toBe(first);
  expect(mailServer.letters).toHaveLength(0);
  await expect(backupNews(store)).resolves.toBe(0);
});

test('tries again, and writes to the owner only after the last failure', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  const { bucket, store } = await backupSite();
  const put = vi.spyOn(bucket, 'put').mockRejectedValue(new RangeError('Away.'));
  await run(store, FIRST_RUN);
  expect(mailServer.letters).toHaveLength(0);
  await run(store, LAST_RUN);
  expect(letterRecipients()).toStrictEqual([ADMINISTRATOR_EMAIL]);
  expect(letterTexts().at(0)).toContain(copy.backups.failureText);
  put.mockRestore();
  await run(store, LAST_RUN);
  expect(bucket.files.has(TODAY_COPY)).toBe(true);
});

test('shows a missing copy to the owner alone, even when the schedule never ran', async () => {
  const { store } = await backupSite();
  await expect(backupNews(store)).resolves.toBe(1);
  await expect(backupNews(store, RELATIVE_EMAIL)).resolves.toBe(0);
  await run(store, FIRST_RUN);
  await expect(backupNews(store)).resolves.toBe(0);
  vi.setSystemTime(Date.parse(NEXT_DAY));
  await expect(backupNews(store)).resolves.toBe(1);
});

test('shows the news when the copies cannot be read, and logs the reason', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const { bucket, store } = await backupSite();
  vi.spyOn(bucket, 'list').mockRejectedValue(new RangeError('Away.'));
  await expect(backupNews(store)).resolves.toBe(1);
  expect(log).toHaveBeenCalledOnce();
});

test('lets go of the months older than six', async () => {
  const { bucket, store } = await backupSite();
  for (const key of ['copies/2025-10-31.json', 'files/2025-10/old', 'copies/2025-11-01.json']) {
    await bucket.put(key, '{}');
  }
  await run(store, FIRST_RUN);
  const keys = [...bucket.files.keys()];
  expect(keys.some((key) => key.includes('2025-10'))).toBe(false);
  expect(keys).toContain('copies/2025-11-01.json');
});

test('keeps the copy when the old ones cannot be deleted', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  const { bucket, store } = await backupSite();
  await bucket.put('copies/2025-10-31.json', '{}');
  vi.spyOn(bucket, 'delete').mockRejectedValue(new RangeError('Away.'));
  await run(store, LAST_RUN);
  expect(bucket.files.has(TODAY_COPY)).toBe(true);
  expect(mailServer.letters).toHaveLength(0);
});

test('does nothing where there is no place for copies or no mail', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  await run(memoryStore(), LAST_RUN);
  const { bucket, store } = await backupSite();
  vi.spyOn(bucket, 'put').mockRejectedValue(new RangeError('Away.'));
  await worker.scheduled(
    { scheduledTime: Date.parse(LAST_RUN) },
    environmentFor(store, RELATIVE_EMAIL),
  );
  expect(mailServer.letters).toHaveLength(0);
});
