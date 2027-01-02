import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { backupSite, PHOTO_KEY, photoBytes, storedContents } from '#tests/support/backup-site';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  RELATIVE_EMAIL,
  sendJson,
} from '#tests/support/worker-calls';

const CHANGE_LIMIT = 250;
const FILE_LIMIT = 200;
const MINUTE_IN_MILLISECONDS = 60_000;
const PATH = '/api/backups';
const passingKeys = ['access-visit:relative@example.test', 'guest-family:digest', 'rl:relative'];

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2026-05-06T10:00:00.000Z'), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function post(store: MemoryStore, path = PATH, email = ADMINISTRATOR_EMAIL): Promise<WorkerAnswer> {
  vi.setSystemTime(Date.now() + MINUTE_IN_MILLISECONDS);
  return sendJson(store, 'POST', path, { email });
}

async function newestName(store: MemoryStore): Promise<string> {
  const { body } = await callWorker(store, 'GET', PATH, { email: ADMINISTRATOR_EMAIL });
  return String(valueAt(listAt(body, 'copies').at(0), 'name'));
}

test('puts back everything that was deleted, changed, or added, byte by byte', async () => {
  const { store } = await backupSite();
  const before = await storedContents(store);
  await post(store);
  const name = await newestName(store);
  await store.delete('anexo:letter');
  await store.delete('acesso:relative@example.test');
  await store.put(PHOTO_KEY, 'another photo', { metadata: { version: 'two' } });
  await store.put('tree-changes', '{"entries":[1]}');
  await store.put('sugestao:late', '{}');
  const { body } = await post(store, `${PATH}/${name}`);
  expect(body).toMatchObject({ changedCount: 5, remainingCount: 0 });
  await expect(storedContents(store)).resolves.toStrictEqual(before);
});

test('puts back a store that lost everything', async () => {
  const { store } = await backupSite();
  const before = new Map(await storedContents(store));
  await post(store);
  const name = await newestName(store);
  store.entries.clear();
  await post(store, `${PATH}/${name}`);
  for (const key of passingKeys) {
    before.delete(key);
  }
  await expect(storedContents(store)).resolves.toStrictEqual(before);
});

test('keeps a copy of the moment before, so a restore can be undone', async () => {
  const { store } = await backupSite();
  await post(store);
  const name = await newestName(store);
  await store.put('sugestao:late', '{"kept":true}');
  const late = await storedContents(store);
  await post(store, `${PATH}/${name}`);
  expect(store.entries.has('sugestao:late')).toBe(false);
  const undoName = await newestName(store);
  expect(undoName).toMatch(/-restore$/u);
  await post(store, `${PATH}/${undoName}`);
  await expect(storedContents(store)).resolves.toStrictEqual(late);
});

test('leaves out what passes, and who came when', async () => {
  const { bucket, store } = await backupSite();
  await post(store);
  const texts = [...bucket.files.values()].map(({ bytes }) => new TextDecoder().decode(bytes));
  for (const key of passingKeys) {
    expect(texts.join('\n')).not.toContain(key);
  }
});

test('stores a file once in each month', async () => {
  const { bucket, store } = await backupSite();
  await post(store);
  const read = vi.spyOn(store, 'getWithMetadata');
  await post(store);
  expect(read).not.toHaveBeenCalled();
  const files = [...bucket.files].filter(([key]) => key.startsWith('files/2026-05/'));
  const lengths = files.map(([key, { bytes }]) => [key, bytes.byteLength]);
  expect(Object.fromEntries(lengths)).toStrictEqual({
    'files/2026-05/anexo%3Aletter': 'a letter'.length,
    'files/2026-05/person-photo%3Aaunt/one': photoBytes.length,
  });
});

test('continues a copy with too many files for one run', async () => {
  const { store } = await backupSite();
  for (let index = 0; index < FILE_LIMIT; index += 1) {
    await store.put(`anexo:${String(index)}`, 'file', { metadata: { nome: 'file' } });
  }
  const { body, response } = await post(store);
  expect(response.status).toBe(HttpStatus.OUT_OF_SERVICE);
  expect(valueAt(body, 'error')).toBe(copy.backups.tooManyFiles);
  const { response: later } = await post(store);
  expect(later.status).toBe(HttpStatus.SUCCESS);
});

test('refuses a restore while the copy of the moment is not whole', async () => {
  const { store } = await backupSite();
  await post(store);
  const name = await newestName(store);
  for (let index = 0; index <= FILE_LIMIT; index += 1) {
    await store.put(`anexo:${String(index)}`, 'file', { metadata: { nome: 'file' } });
  }
  const before = await storedContents(store);
  const { response } = await post(store, `${PATH}/${name}`);
  expect(response.status).toBe(HttpStatus.OUT_OF_SERVICE);
  await expect(storedContents(store)).resolves.toStrictEqual(before);
});

test('says how much is left, and finishes on the next try', async () => {
  const { store } = await backupSite();
  for (let index = 0; index < CHANGE_LIMIT; index += 1) {
    await store.put(`tree-change:${String(index)}`, '{}');
  }
  await post(store);
  const name = await newestName(store);
  const before = await storedContents(store);
  for (let index = 0; index < CHANGE_LIMIT; index += 1) {
    await store.delete(`tree-change:${String(index)}`);
  }
  await store.delete('tree-changes');
  const first = await post(store, `${PATH}/${name}`);
  expect(first.body).toMatchObject({ remainingCount: 1 });
  const second = await post(store, `${PATH}/${name}`);
  expect(second.body).toMatchObject({ remainingCount: 0 });
  await expect(storedContents(store)).resolves.toStrictEqual(before);
});

test('counts a file that is gone from the copies, and puts back the rest', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const { bucket, store } = await backupSite();
  await post(store);
  const name = await newestName(store);
  await store.delete(PHOTO_KEY);
  await store.delete('tree-changes');
  const paths = [...bucket.files.keys()].filter((path) => path.includes('person-photo'));
  await bucket.delete(paths);
  const { body } = await post(store, `${PATH}/${name}`);
  expect(body).toMatchObject({ changedCount: 1, remainingCount: 1 });
  expect(store.entries.has('tree-changes')).toBe(true);
  expect(log).toHaveBeenCalledOnce();
});

test('is only for the owner', async () => {
  const { bucket, store } = await backupSite();
  const listed = await callWorker(store, 'GET', PATH);
  const copied = await post(store, PATH, RELATIVE_EMAIL);
  expect(listed.response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(copied.response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(bucket.files.size).toBe(0);
});

test('refuses a form of another site, an odd name, and a copy that is gone', async () => {
  const { store } = await backupSite();
  const form = await callWorker(store, 'POST', PATH, { body: '', email: ADMINISTRATOR_EMAIL });
  const odd = await post(store, `${PATH}/..`);
  const gone = await post(store, `${PATH}/2026-05-01`);
  expect(form.response.status).toBe(HttpStatus.WRONG_KIND);
  expect(odd.response.status).toBe(HttpStatus.NOT_FOUND);
  expect(gone.body).toMatchObject({ error: copy.backups.notFound });
});

test('says when the address has no place for copies', async () => {
  const { body } = await callWorker(memoryStore(), 'GET', PATH, { email: ADMINISTRATOR_EMAIL });
  expect(valueAt(body, 'error')).toBe(copy.backups.setupMissing);
});
