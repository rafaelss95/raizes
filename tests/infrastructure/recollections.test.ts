import { expect, test } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { RECOLLECTIONS_PATH } from '#source/infrastructure/wire-format';
import { memoryStore } from '#tests/support/memory-store';
import {
  callWorker,
  listAt,
  RELATIVE_EMAIL,
  review,
  sendJson,
  sendSuggestion,
} from '#tests/support/worker-calls';

const ID = 'wedding:grandfather+grandmother';
const OTHER_EMAIL = 'other@example.test';

async function closedFor(store: MemoryStore, email = RELATIVE_EMAIL): Promise<unknown> {
  const { body } = await callWorker(store, 'GET', RECOLLECTIONS_PATH, { email });
  return valueAt(body, 'closedIds');
}

function storeForTwo(profile: AccessProfile = AccessProfile.FAMILY): MemoryStore {
  const store = memoryStore();
  store.entries.set(`acesso:${OTHER_EMAIL}`, { text: JSON.stringify({ profile }) });
  return store;
}

test('closes a question only for who does not know the answer', async () => {
  const store = storeForTwo();
  await sendJson(store, 'POST', RECOLLECTIONS_PATH, { id: ID, reply: 'unknown' });
  await expect(closedFor(store)).resolves.toStrictEqual([ID]);
  await expect(closedFor(store, OTHER_EMAIL)).resolves.toStrictEqual([]);
});

test('keeps a question open after a no for now', async () => {
  const store = memoryStore();
  await sendJson(store, 'POST', RECOLLECTIONS_PATH, { id: ID, reply: 'later' });
  await expect(closedFor(store)).resolves.toStrictEqual([]);
  const { body } = await callWorker(store, 'GET', RECOLLECTIONS_PATH);
  expect(listAt(body, 'replies')).toMatchObject([{ reply: 'later' }]);
});

test('closes an answered question for everyone, until the answer is refused', async () => {
  const store = storeForTwo();
  const { body } = await sendSuggestion(store, { lembrancaId: ID, mensagem: '1925' });
  await expect(closedFor(store, OTHER_EMAIL)).resolves.toStrictEqual([ID]);
  await review(store, String(valueAt(body, 'id')), { status: 'recusada' });
  await expect(closedFor(store, OTHER_EMAIL)).resolves.toStrictEqual([]);
  await expect(closedFor(store)).resolves.toStrictEqual([ID]);
});

test('keeps one copy of an answer that was sent twice', async () => {
  const store = memoryStore();
  await sendSuggestion(store, { lembrancaId: ID, mensagem: '1925' });
  await sendSuggestion(store, { lembrancaId: ID, mensagem: '1925' });
  const stored = [...store.entries.values()].filter(({ text }) => text.includes(ID));
  expect(stored).toHaveLength(1);
});

test.each([{ id: 'no id', reply: 'unknown' }, { id: ID, reply: 'answered' }, { id: ID }])(
  'refuses the reply %o',
  async (body) => {
    const { response } = await sendJson(memoryStore(), 'POST', RECOLLECTIONS_PATH, body);
    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
  },
);

test('asks nothing of a guest', async () => {
  const store = storeForTwo(AccessProfile.GUEST);
  const { response } = await callWorker(store, 'GET', RECOLLECTIONS_PATH, { email: OTHER_EMAIL });
  expect(response.status).toBe(HttpStatus.FORBIDDEN);
});
