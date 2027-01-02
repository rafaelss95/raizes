import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { serverScreen } from '#source/infrastructure/site-failures';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  listAt,
  RELATIVE_EMAIL,
} from '#tests/support/worker-calls';

const DEVICE_LIMIT = 10;
const FAILURES_PATH = '/api/site-failures';
const GUEST_EMAIL = 'guest@example.test';
const LATER = '2026-12-02T10:00:00.000Z';
const LONG_LENGTH = 3000;
const MONTH_IN_SECONDS = 2_592_000;
const NOW = '2026-12-01T10:00:00.000Z';
const PLACE = 'first-screen-Ab1.js:1:20';
const PRIVATE_NAME = 'Rosa';
const TOTAL_LIMIT = 80;
const VERSION = 'abcdef0123456789';
const report = {
  message: "Cannot read properties of undefined (reading 'Rosa')",
  name: 'TypeError',
  places: PLACE,
  screen: 'book',
  version: VERSION,
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function listed(store: MemoryStore): Promise<ReadonlyArray<unknown>> {
  const { body } = await callWorker(store, 'GET', FAILURES_PATH, { email: ADMINISTRATOR_EMAIL });
  return listAt(body, 'failures');
}

async function notified(store: MemoryStore, email: string): Promise<ReadonlyArray<unknown>> {
  const { body } = await callWorker(store, 'GET', '/api/notifications', { email });
  return listAt(body, 'notifications');
}

function send(
  store: MemoryStore,
  body: JsonRecord = report,
  { address = '10.0.0.1', email = RELATIVE_EMAIL }: Sender = {},
): Promise<WorkerAnswer> {
  return callWorker(store, 'POST', FAILURES_PATH, {
    body: JSON.stringify(body),
    email,
    headers: {
      'cf-connecting-ip': address,
      'content-type': 'application/json',
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7) Version/26.1 Safari/604.1',
    },
  });
}

function storeWithGuest(): MemoryStore {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, { text: '{"kind":"guest"}' });
  return store;
}

test('joins the same failure in one record, and counts it', async () => {
  const store = memoryStore();
  await send(store);
  vi.setSystemTime(new Date(LATER));
  await send(store, { ...report, screen: 'people' });
  await expect(listed(store)).resolves.toMatchObject([
    {
      count: 2,
      device: 'iPhone, Safari 26',
      firstAt: NOW,
      lastAt: LATER,
      message: 'Cannot read properties of undefined',
      name: 'TypeError',
      origin: 'page',
      places: [PLACE],
      screen: 'people',
      version: 'abcdef012345',
    },
  ]);
});

test('keeps nothing about the person or the family, and forgets in a month', async () => {
  const store = memoryStore();
  await send(store, { ...report, name: PRIVATE_NAME, person: PRIVATE_NAME, screen: PRIVATE_NAME });
  const stored = [...store.entries].filter(([key]) => key.startsWith('site-failure'));
  const text = JSON.stringify(stored);
  expect(text).not.toContain(PRIVATE_NAME);
  expect(text).not.toContain(RELATIVE_EMAIL);
  expect(text).not.toContain('10.0.0.1');
  const lives = stored.map(([, { options }]) => options?.expirationTtl);
  expect(lives).toContain(MONTH_IN_SECONDS);
});

test('limits what one device and all of them send in a day', async () => {
  const store = memoryStore();
  for (let count = 0; count < DEVICE_LIMIT; count += 1) {
    const { response } = await send(store);
    expect(response.status).toBe(HttpStatus.SUCCESS);
  }
  const { response: refused } = await send(store);
  expect(refused.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
  for (let count = DEVICE_LIMIT; count < TOTAL_LIMIT; count += 1) {
    await send(store, report, { address: `10.0.1.${String(count)}` });
  }
  const { response: last } = await send(store, report, { address: '10.0.2.1' });
  expect(last.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
  vi.setSystemTime(new Date(LATER));
  const { response: nextDay } = await send(store);
  expect(nextDay.status).toBe(HttpStatus.SUCCESS);
});

test('refuses what is not a small report', async () => {
  const store = memoryStore();
  const long = await send(store, { ...report, message: 'a'.repeat(LONG_LENGTH) });
  const plain = await callWorker(store, 'POST', FAILURES_PATH, { body: '{}' });
  const empty = await callWorker(store, 'POST', FAILURES_PATH, {
    headers: { 'content-type': 'application/json' },
  });
  expect([long, plain, empty].map(({ response }) => response.status)).toStrictEqual([
    HttpStatus.BAD_REQUEST,
    HttpStatus.BAD_REQUEST,
    HttpStatus.BAD_REQUEST,
  ]);
  await expect(listed(store)).resolves.toStrictEqual([]);
});

test('hears a guest, and shows the list only to the owner', async () => {
  const store = storeWithGuest();
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, { text: '{"profile":"administrator"}' });
  const { response } = await send(store, report, { email: GUEST_EMAIL });
  expect(response.status).toBe(HttpStatus.SUCCESS);
  for (const email of [GUEST_EMAIL, RELATIVE_EMAIL]) {
    const { response: refused } = await callWorker(store, 'GET', FAILURES_PATH, { email });
    expect(refused.status).toBe(HttpStatus.FORBIDDEN);
  }
  await expect(notified(store, RELATIVE_EMAIL)).resolves.toStrictEqual([]);
  await expect(notified(store, ADMINISTRATOR_EMAIL)).resolves.toMatchObject([
    { createdAt: NOW, kind: 'failure', message: 'iPhone, Safari 26', subject: 'book' },
  ]);
});

test('tells again about a failure that comes back after the owner removed it', async () => {
  const store = memoryStore();
  await send(store);
  const [first] = await notified(store, ADMINISTRATOR_EMAIL);
  const [failure] = await listed(store);
  const id = String(valueAt(failure, 'id'));
  const removal = { email: ADMINISTRATOR_EMAIL };
  await callWorker(store, 'DELETE', `${FAILURES_PATH}/${id}`, removal);
  await expect(listed(store)).resolves.toStrictEqual([]);
  vi.setSystemTime(new Date(LATER));
  await send(store);
  const [second] = await notified(store, ADMINISTRATOR_EMAIL);
  expect(valueAt(second, 'id')).not.toBe(valueAt(first, 'id'));
  const { response } = await callWorker(store, 'DELETE', `${FAILURES_PATH}/other`, removal);
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

test('keeps a failure of the server once, without the end of the address', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  const failure = new TypeError(`KV GET failed: 500 ${PRIVATE_NAME}.`);
  const get = vi.spyOn(store, 'get');
  const environment = environmentFor(store, RELATIVE_EMAIL);
  const address = `http://localhost/api/person-photos/${PRIVATE_NAME}`;
  for (const visited of [address, address]) {
    get.mockRejectedValueOnce(failure);
    await worker.fetch(new Request(visited), environment);
  }
  get.mockRejectedValueOnce(failure);
  expect(serverScreen(new URL(address).pathname)).toBe('/api/person-photos');
  const page = await worker.fetch(new Request('http://localhost/'), environment);
  await expect(page.text()).resolves.toContain(copy.access.failure);
  await expect(listed(store)).resolves.toMatchObject([
    { count: 2, message: 'KV GET failed: 500', origin: 'server', screen: '/' },
  ]);
  expect(JSON.stringify([...store.entries])).not.toContain(PRIVATE_NAME);
});

test('answers as before when the failure cannot be stored', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  const failure = new TypeError('The store is away.');
  vi.spyOn(store, 'get').mockRejectedValue(failure);
  const environment = environmentFor(store, RELATIVE_EMAIL);
  const response = await worker.fetch(new Request('http://localhost/api/updates'), environment);
  expect(response.status).toBe(HttpStatus.FAILURE);
  expect(log).toHaveBeenCalledWith(failure);
});

type Sender = { address?: string; email?: string };
