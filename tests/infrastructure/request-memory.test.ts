import { expect, test, vi } from 'vitest';
import type { KeyValueStore } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { withRequestMemory } from '#source/infrastructure/request-memory';
import { KeyPrefix } from '#source/infrastructure/wire-format';
import { memoryStore } from '#tests/support/memory-store';
import { callWorker, environmentFor, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FIRST = `${KeyPrefix.SUGGESTION}first`;
const SECOND = `${KeyPrefix.SUGGESTION}second`;

function remembering(store: MemoryStore): KeyValueStore {
  return withRequestMemory(environmentFor(store, RELATIVE_EMAIL)).SUGESTOES;
}

test('reads each key once to send the page', async () => {
  const store = memoryStore();
  const read = vi.spyOn(store, 'get');
  await callWorker(store, 'GET', '/');
  const keys = read.mock.calls.map(([asked]) => String(asked));
  expect(keys.length).toBeGreaterThan(1);
  expect(keys).toStrictEqual([...new Set(keys)]);
});

test('remembers between requests who was just here', async () => {
  const store = memoryStore();
  await callWorker(store, 'GET', '/');
  const write = vi.spyOn(store, 'put');
  const read = vi.spyOn(store, 'get');
  await callWorker(store, 'GET', '/');
  const visits = [read.mock.calls, write.mock.calls].flat().map(([asked]) => String(asked));
  expect(visits.filter((key) => key.startsWith(KeyPrefix.ACCESS_VISIT))).toStrictEqual([]);
});

test('reads a key again after writing or deleting it', async () => {
  const store = remembering(memoryStore());
  await expect(store.get(FIRST)).resolves.toBeNull();
  await store.put(FIRST, 'written');
  await expect(store.get(FIRST)).resolves.toBe('written');
  await store.delete(FIRST);
  await expect(store.get(FIRST)).resolves.toBeNull();
});

test('lists a prefix once until one of its keys changes', async () => {
  const inner = memoryStore();
  const list = vi.spyOn(inner, 'list');
  const store = remembering(inner);
  const options = { prefix: KeyPrefix.SUGGESTION };
  await store.list(options);
  await store.put(KeyPrefix.ACCESS, '');
  await store.list(options);
  expect(list).toHaveBeenCalledOnce();
  await store.put(SECOND, '');
  await expect(store.list(options)).resolves.toMatchObject({ keys: [{ name: SECOND }] });
});

test('asks for every page of a list and for many keys at once', async () => {
  const inner = memoryStore();
  const store = remembering(inner);
  await store.put(FIRST, 'one');
  await store.put(SECOND, 'two');
  await expect(store.list({ cursor: FIRST, prefix: KeyPrefix.SUGGESTION })).resolves.toMatchObject({
    keys: [{ name: SECOND }],
  });
  await expect(store.get([FIRST, SECOND])).resolves.toStrictEqual(
    new Map([
      [FIRST, 'one'],
      [SECOND, 'two'],
    ]),
  );
});

test('tries again after a read that failed', async () => {
  const inner = memoryStore();
  vi.spyOn(inner, 'get').mockRejectedValueOnce(new TypeError('The store is away.'));
  const store = remembering(inner);
  await expect(store.get(FIRST)).rejects.toThrow(TypeError);
  await expect(store.get(FIRST)).resolves.toBeNull();
});
