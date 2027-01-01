import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { KeyValueStore } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { withKeySummaries } from '#source/infrastructure/key-summaries';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  RELATIVE_EMAIL,
  sendSuggestion,
} from '#tests/support/worker-calls';

const EIGHT_MINUTES = 480_000;
const FIRST = `${KeyPrefix.SUGGESTION}first`;
const SECOND = `${KeyPrefix.SUGGESTION}second`;
const SEVEN_HOURS = 25_200_000;
const START = Date.parse('2026-05-06T12:00:00.000Z');
const tooManyWrites = new TypeError('KV PUT failed: 429 Too Many Requests.');

beforeEach(() => {
  vi.useFakeTimers({ now: START, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function names(
  store: KeyValueStore,
  prefix: string = KeyPrefix.SUGGESTION,
): Promise<unknown> {
  const keys = await storedKeys({ ...environmentFor(memoryStore(), ''), SUGESTOES: store }, prefix);
  return keys.map(({ name }) => name);
}

function pass(milliseconds: number): void {
  vi.setSystemTime(Date.now() + milliseconds);
}

function slowPlace(store: MemoryStore, arrivals: (() => void)[]): MemoryStore {
  return {
    ...store,
    put: async (key, value, options): Promise<void> => {
      if (key === SECOND) {
        await new Promise<void>((resolve) => {
          arrivals.push(resolve);
        });
      }
      await store.put(key, value, options);
    },
  };
}

function summarized(store: MemoryStore): KeyValueStore {
  return withKeySummaries(environmentFor(store, RELATIVE_EMAIL)).SUGESTOES;
}

function otherPlace(store: MemoryStore): MemoryStore {
  return { ...store };
}

test('reads the keys from the summary once nothing changes', async () => {
  const store = memoryStore();
  const list = vi.spyOn(store, 'list');
  const site = summarized(store);
  await site.put(FIRST, '', { metadata: { flag: 'read' } });
  await expect(names(site)).resolves.toStrictEqual([FIRST]);
  pass(EIGHT_MINUTES);
  await expect(names(site)).resolves.toStrictEqual([FIRST]);
  const { length: count } = list.mock.calls;
  const page = await site.list({ prefix: KeyPrefix.SUGGESTION });
  expect(page.keys).toStrictEqual([{ metadata: { flag: 'read' }, name: FIRST }]);
  expect(list).toHaveBeenCalledTimes(count);
});

test('loses nothing when two people write at the same moment', async () => {
  const store = memoryStore();
  const [one, other] = [summarized(otherPlace(store)), summarized(otherPlace(store))];
  await names(one);
  await Promise.all([one.put(FIRST, '1'), other.put(SECOND, '2')]);
  await expect(names(one)).resolves.toStrictEqual([FIRST, SECOND]);
  pass(EIGHT_MINUTES);
  await expect(names(other)).resolves.toStrictEqual([FIRST, SECOND]);
  await expect(names(one)).resolves.toStrictEqual([FIRST, SECOND]);
});

test('keeps no summary while a write may still be arriving', async () => {
  const store = memoryStore();
  const arrivals: (() => void)[] = [];
  const late = slowPlace(store, arrivals);
  const site = summarized(store);
  const saving = summarized(late).put(SECOND, '2');
  await vi.waitFor(() => {
    expect(arrivals).toHaveLength(1);
  });
  await expect(names(site)).resolves.toStrictEqual([]);
  arrivals.at(0)?.();
  await saving;
  await expect(names(site)).resolves.toStrictEqual([SECOND]);
});

test('drops a deleted key from the summary', async () => {
  const store = memoryStore();
  const site = summarized(store);
  await site.put(FIRST, '1');
  pass(EIGHT_MINUTES);
  await names(site);
  await site.delete(FIRST);
  await expect(names(site)).resolves.toStrictEqual([]);
});

test('lists again after some hours, in case a change was not announced', async () => {
  const store = memoryStore();
  const site = summarized(store);
  await names(site);
  await store.put(FIRST, '1');
  await expect(names(site)).resolves.toStrictEqual([]);
  pass(SEVEN_HOURS);
  await expect(names(site)).resolves.toStrictEqual([FIRST]);
});

test('announces many changes of one minute once', async () => {
  const store = memoryStore();
  const put = vi.spyOn(store, 'put');
  const site = summarized(store);
  await site.put(FIRST, '1');
  await site.put(SECOND, '2');
  expect(put.mock.calls.map(([key]) => key)).toStrictEqual([
    `${KeyPrefix.KEY_CHANGE}${KeyPrefix.SUGGESTION}`,
    FIRST,
    SECOND,
  ]);
});

test('stores the change when someone else announced one in the same second', async () => {
  const store = memoryStore();
  const site = summarized(store);
  vi.spyOn(store, 'put').mockRejectedValueOnce(tooManyWrites);
  await site.put(FIRST, '1');
  expect(store.entries.has(FIRST)).toBe(true);
});

test('stores nothing when the change cannot be announced', async () => {
  const store = memoryStore();
  const site = summarized(store);
  vi.spyOn(store, 'put').mockRejectedValueOnce(new TypeError('KV PUT failed: 500.'));
  await expect(site.put(FIRST, '1')).rejects.toThrow(TypeError);
  expect(store.entries.has(FIRST)).toBe(false);
});

test('still answers when the summary cannot be kept', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  await store.put(FIRST, '1');
  vi.spyOn(store, 'put').mockRejectedValue(tooManyWrites);
  await expect(names(summarized(store))).resolves.toStrictEqual([FIRST]);
});

test('keeps one summary for each e-mail, and lists the other keys directly', async () => {
  const store = memoryStore();
  const site = summarized(store);
  const own = `${KeyPrefix.NOTIFICATION_MARK}${RELATIVE_EMAIL}:`;
  const marks = [`${own}now:one`, `${KeyPrefix.NOTIFICATION_MARK}${ADMINISTRATOR_EMAIL}:now:two`];
  for (const mark of marks) {
    await site.put(mark, '');
  }
  await expect(names(site, own)).resolves.toStrictEqual(marks.slice(0, 1));
  await expect(names(site, KeyPrefix.NOTIFICATION_MARK)).resolves.toHaveLength(marks.length);
  await site.put(`${KeyPrefix.CALENDAR_LINK}digest`, '{}');
  expect(store.entries.has(`${KeyPrefix.KEY_CHANGE}${own}`)).toBe(true);
  expect(store.entries.has(`${KeyPrefix.KEY_CHANGE}${KeyPrefix.CALENDAR_LINK}`)).toBe(false);
});

test('an open page of the owner stops listing when nothing changes', async () => {
  const store = memoryStore();
  await sendSuggestion(store, { mensagem: 'A note.' });
  pass(EIGHT_MINUTES);
  const paths = ['/api/access', '/api/notifications', '/api/tree-changes'];
  const ask = (): Promise<unknown> =>
    Promise.all(
      paths.map((path) => callWorker(store, 'GET', path, { email: ADMINISTRATOR_EMAIL })),
    );
  await ask();
  const list = vi.spyOn(store, 'list');
  pass(EIGHT_MINUTES);
  await ask();
  expect(list).not.toHaveBeenCalled();
});
