import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import { birthEdit, childAddition } from '#tests/support/tree-entries';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  RELATIVE_EMAIL,
  sendJson,
  sendSuggestion,
} from '#tests/support/worker-calls';

const CHANGES_PATH = '/api/tree-changes';
const HISTORY_PATH = '/api/tree-history';
const STEP_COUNT = 2;
const FIRST_ID = '00000001';
const SECOND_ID = '00000002';

function entriesOf({ body }: WorkerAnswer): ReadonlyArray<unknown> {
  return listAt(body, 'entries');
}

function mark(store: MemoryStore, id: string, isUndone: unknown): Promise<WorkerAnswer> {
  return sendJson(store, 'PATCH', `${CHANGES_PATH}/${id}`, {
    email: ADMINISTRATOR_EMAIL,
    isUndone,
  });
}

function save(store: MemoryStore, details: SavedChange = {}): Promise<WorkerAnswer> {
  const { change = birthEdit, email = ADMINISTRATOR_EMAIL, id = FIRST_ID } = details;
  const { suggestionId = '' } = details;
  return sendJson(store, 'POST', CHANGES_PATH, { change, email, id, suggestionId });
}

async function shownIds(store: MemoryStore): Promise<ReadonlyArray<unknown>> {
  const answer = await callWorker(store, 'GET', CHANGES_PATH);
  return entriesOf(answer).map((entry) => valueAt(entry, 'id'));
}

async function suggestionStatus(store: MemoryStore): Promise<unknown> {
  const { body } = await callWorker(store, 'GET', '/api/own-suggestions');
  return valueAt(listAt(body, 'sugestoes').at(0), 'status');
}

test('shows a change to the family at once, without the e-mails', async () => {
  const store = memoryStore();
  await save(store);
  const { body, text } = await callWorker(store, 'GET', CHANGES_PATH);
  expect(valueAt(listAt(body, 'entries').at(0), 'change')).toStrictEqual(birthEdit);
  expect(text).not.toContain('example.test');
});

test('lets only an administrator change the tree or read its history', async () => {
  const store = memoryStore();
  const answers = [
    await save(store, { email: RELATIVE_EMAIL }),
    await callWorker(store, 'GET', HISTORY_PATH),
    await sendJson(store, 'PATCH', `${CHANGES_PATH}/${FIRST_ID}`, { isUndone: true }),
  ];
  for (const { response } of answers) {
    expect(response.ok).toBe(false);
  }
  await expect(shownIds(store)).resolves.toStrictEqual([]);
});

test('puts an approved suggestion in the tree and tells the sender', async () => {
  const store = memoryStore();
  const { body } = await sendSuggestion(store, { autor: 'Eva', mensagem: 'Born in 1931' });
  const suggestionId = String(valueAt(body, 'id'));
  const saved = await save(store, { suggestionId });
  expect(entriesOf(saved).at(0)).toMatchObject({
    email: ADMINISTRATOR_EMAIL,
    suggestedBy: 'Eva',
    suggestedByEmail: RELATIVE_EMAIL,
    suggestionId,
  });
  await expect(suggestionStatus(store)).resolves.toBe('incluida');
  const seen = await callWorker(store, 'GET', CHANGES_PATH);
  expect(valueAt(entriesOf(seen).at(0), 'isOwn')).toBe(true);
  await mark(store, FIRST_ID, true);
  await expect(suggestionStatus(store)).resolves.toBe('pendente');
  await mark(store, FIRST_ID, false);
  await expect(suggestionStatus(store)).resolves.toBe('incluida');
});

test('undoes a change and puts it back, keeping every step', async () => {
  const store = memoryStore();
  await save(store);
  await mark(store, FIRST_ID, true);
  await expect(shownIds(store)).resolves.toStrictEqual([]);
  const repeated = await mark(store, FIRST_ID, true);
  expect(entriesOf(repeated)).toHaveLength(STEP_COUNT);
  await mark(store, FIRST_ID, false);
  await expect(shownIds(store)).resolves.toStrictEqual([FIRST_ID]);
  const history = await callWorker(store, 'GET', HISTORY_PATH, { email: ADMINISTRATOR_EMAIL });
  expect(
    entriesOf(history).map((entry) => valueAt(valueAt(entry, 'change'), 'kind')),
  ).toStrictEqual(['edit', 'undo', 'redo']);
});

test('keeps one change when the same one arrives twice', async () => {
  const store = memoryStore();
  await save(store);
  const again = await save(store);
  expect(again.response.ok).toBe(true);
  expect(entriesOf(again)).toHaveLength(1);
});

test('finds again a change that the shared list lost', async () => {
  const store = memoryStore();
  await save(store);
  const older = new Map(store.entries);
  await save(store, { change: childAddition, id: SECOND_ID });
  store.entries.delete('tree-changes');
  for (const [key, entry] of older) {
    store.entries.set(key, entry);
  }
  const list = vi.fn<MemoryStore['list']>().mockRejectedValue(new TypeError('Limit reached.'));
  const limitedStore = { ...store, list };
  await expect(shownIds(limitedStore)).resolves.toStrictEqual([FIRST_ID]);
  await expect(shownIds(store)).resolves.toStrictEqual([FIRST_ID, SECOND_ID]);
  await callWorker(store, 'GET', HISTORY_PATH, { email: ADMINISTRATOR_EMAIL });
  await expect(shownIds(limitedStore)).resolves.toStrictEqual([FIRST_ID, SECOND_ID]);
});

test('waits and writes the shared list again when it changes too fast', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  const store = memoryStore();
  const busyStore = busyPlace(store);
  const saving = save(busyStore);
  await vi.waitFor(() => {
    expect(vi.getTimerCount()).toBe(1);
  });
  await vi.runAllTimersAsync();
  await saving;
  vi.useRealTimers();
  await expect(shownIds(store)).resolves.toStrictEqual([FIRST_ID]);
});

test('refuses what is not a change', async () => {
  const store = memoryStore();
  await save(store);
  const answers = [
    await save(store, { id: 'no id' }),
    await save(store, { change: { kind: 'other' }, id: SECOND_ID }),
    await save(store, { id: SECOND_ID, suggestionId: 'missing' }),
    await mark(store, FIRST_ID, 'yes'),
    await mark(store, SECOND_ID, true),
    await callWorker(store, 'DELETE', CHANGES_PATH, { email: ADMINISTRATOR_EMAIL }),
  ];
  expect(answers.map(({ body }) => valueAt(body, 'error'))).toStrictEqual([
    copy.text.invalidSubmission,
    copy.text.invalidSubmission,
    copy.text.suggestionNotFound,
    copy.text.invalidSubmission,
    copy.text.treeChangeNotFound,
    copy.text.notFound,
  ]);
  expect(answers.at(-1)?.response.status).toBe(HttpStatus.NOT_FOUND);
  await expect(shownIds(store)).resolves.toStrictEqual([FIRST_ID]);
});

function busyPlace(store: MemoryStore): MemoryStore {
  const refusals = [new TypeError('Too many requests.')];
  return {
    ...store,
    put: async (key, value, options): Promise<void> => {
      const refusal = key === 'tree-changes' ? refusals.pop() : null;
      if (refusal != null) {
        throw refusal;
      }
      await store.put(key, value, options);
    },
  };
}

type SavedChange = { change?: object; email?: string; id?: string; suggestionId?: string };
