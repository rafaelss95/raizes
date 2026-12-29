import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  RELATIVE_EMAIL,
  review,
  sendJson,
  sendSuggestion,
} from '#tests/support/worker-calls';

const NOTE = 'note';
const NOTIFICATIONS_PATH = '/api/notifications';
const READ_ALL_PATH = '/api/notifications/read-all';
const READ_PATH = '/api/notifications/read';
const TREE_CHANGE_ID = 'tree-change-1';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-01T10:00:00.000Z'), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

test('tells the administrator about a new suggestion and nobody else', async () => {
  const store = memoryStore();
  const id = await sentId(store, RELATIVE_EMAIL);
  const [administrator, relative] = await Promise.all([
    notificationsFor(store, ADMINISTRATOR_EMAIL),
    notificationsFor(store, RELATIVE_EMAIL),
  ]);
  expect(listAt(administrator.body, 'notifications')).toStrictEqual([
    {
      authorName: copy.text.defaultAuthor,
      createdAt: '2026-12-01T10:00:00.000Z',
      id,
      kind: 'suggestion',
      message: NOTE,
      subject: copy.text.defaultPerson,
      suggestionId: id,
    },
  ]);
  expect(listAt(relative.body, 'notifications')).toStrictEqual([]);
});

test('tells nobody about what they did themselves', async () => {
  const store = memoryStore();
  const id = await sentId(store, ADMINISTRATOR_EMAIL);
  await review(store, id, { status: 'aprovada' });
  await expect(kindsFor(store, ADMINISTRATOR_EMAIL)).resolves.toStrictEqual([]);
});

test('tells the sender about each answer and the administrator about the reply', async () => {
  const store = memoryStore();
  const id = await sentId(store, RELATIVE_EMAIL);
  await reviewLater(store, id, 'aguardando');
  vi.setSystemTime(Date.now() + 1);
  await sendJson(store, 'POST', `/api/own-suggestions/${id}`, { mensagem: NOTE });
  await reviewLater(store, id, 'recusada');
  await reviewLater(store, id, 'pendente');
  await reviewLater(store, id, 'aprovada');
  await reviewLater(store, id, 'incluida');
  await expect(kindsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([
    'added',
    'approved',
    'refused',
    'question',
  ]);
  await expect(kindsFor(store, ADMINISTRATOR_EMAIL)).resolves.toStrictEqual([
    'reply',
    'suggestion',
  ]);
});

test('keeps the order of the answers sent in the same moment', async () => {
  const store = memoryStore();
  const id = await sentId(store, RELATIVE_EMAIL);
  for (const status of ['recusada', 'pendente', 'aprovada', 'incluida']) {
    await review(store, id, { status });
  }
  await expect(kindsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([
    'added',
    'approved',
    'refused',
  ]);
});

test('keeps what each person read apart', async () => {
  const store = memoryStore();
  await mark(store, TREE_CHANGE_ID, true);
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([TREE_CHANGE_ID]);
  await expect(readIdsFor(store, ADMINISTRATOR_EMAIL)).resolves.toStrictEqual([]);
  await mark(store, TREE_CHANGE_ID, false);
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([]);
});

test('marks every notification as read, and lets one go back to unread', async () => {
  const store = memoryStore();
  await mark(store, 'earlier', true);
  vi.setSystemTime(Date.now() + 1);
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: [TREE_CHANGE_ID, 'other', 'not valid', 1] });
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([
    'earlier',
    TREE_CHANGE_ID,
    'other',
  ]);
  vi.setSystemTime(Date.now() + 1);
  await mark(store, 'other', false);
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([
    'earlier',
    TREE_CHANGE_ID,
  ]);
});

test('ignores a mark older than the last time everything was read', async () => {
  const store = memoryStore();
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: [TREE_CHANGE_ID] });
  storeOldMark(store);
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([TREE_CHANGE_ID]);
});

test('follows the latest mark, whatever the order of the keys', async () => {
  const store = memoryStore();
  await mark(store, TREE_CHANGE_ID, true);
  storeOldMark(store);
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([TREE_CHANGE_ID]);
});

test('orders the marks by the moment of the choice, not by their arrival', async () => {
  const store = memoryStore();
  const earlier = new Date(Date.now() - 1).toISOString();
  await mark(store, TREE_CHANGE_ID, true);
  await sendJson(store, 'POST', READ_PATH, {
    id: TREE_CHANGE_ID,
    isRead: false,
    markedAt: earlier,
  });
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([TREE_CHANGE_ID]);
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: ['other'] });
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: ['late'], markedAt: earlier });
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([
    'late',
    'other',
    TREE_CHANGE_ID,
  ]);
});

test('does not let a very late choice undo a later one', async () => {
  const store = memoryStore();
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: [TREE_CHANGE_ID] });
  await sendJson(store, 'POST', READ_PATH, {
    id: TREE_CHANGE_ID,
    isRead: false,
    markedAt: '2026-12-01T08:00:00.000Z',
  });
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([TREE_CHANGE_ID]);
});

test('keeps both when two devices mark everything as read at once', async () => {
  const store = memoryStore();
  await Promise.all([
    sendJson(store, 'POST', READ_ALL_PATH, { ids: [TREE_CHANGE_ID] }),
    sendJson(store, 'POST', READ_ALL_PATH, { ids: ['other'] }),
  ]);
  const readIds = await readIdsFor(store, RELATIVE_EMAIL);
  expect(new Set(readIds)).toStrictEqual(new Set([TREE_CHANGE_ID, 'other']));
});

test('keeps a single choice made in the same moment as reading everything', async () => {
  const store = memoryStore();
  await mark(store, TREE_CHANGE_ID, false);
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: [TREE_CHANGE_ID, 'other'] });
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual(['other']);
});

test('keeps the order of choices a little ahead of the server', async () => {
  const store = memoryStore();
  const choices = [
    { isRead: true, markedAt: new Date(Date.now() + 1).toISOString() },
    { isRead: false, markedAt: new Date().toISOString() },
  ];
  for (const choice of choices) {
    await sendJson(store, 'POST', READ_PATH, { id: TREE_CHANGE_ID, ...choice });
  }
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([TREE_CHANGE_ID]);
});

test('does not trust a clock ahead of the server', async () => {
  const store = memoryStore();
  await sendJson(store, 'POST', READ_PATH, {
    id: TREE_CHANGE_ID,
    isRead: true,
    markedAt: '2030-01-01T00:00:00.000Z',
  });
  vi.setSystemTime(Date.now() + 1);
  await mark(store, TREE_CHANGE_ID, false);
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual([]);
});

test('keeps a mark made while everything is being marked as read', async () => {
  const store = memoryStore();
  await mark(store, TREE_CHANGE_ID, true);
  vi.setSystemTime(Date.now() + 1);
  const { put } = store;
  vi.spyOn(store, 'put').mockImplementationOnce(async (...entry) => {
    vi.setSystemTime(Date.now() + 1);
    await mark(store, TREE_CHANGE_ID, false);
    vi.setSystemTime(Date.now() + 1);
    await put(...entry);
  });
  await sendJson(store, 'POST', READ_ALL_PATH, { ids: [TREE_CHANGE_ID, 'other'] });
  await expect(readIdsFor(store, RELATIVE_EMAIL)).resolves.toStrictEqual(['other']);
});

test('shows the news of an administrator to who has the token', async () => {
  const store = memoryStore();
  await sentId(store, ADMINISTRATOR_EMAIL);
  const { body } = await callWorker(store, 'GET', NOTIFICATIONS_PATH, { isAdministrator: true });
  expect(listAt(body, 'notifications')).toHaveLength(1);
});

test('refuses a mark without a valid notification and an unknown path', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    sendJson(store, 'POST', READ_PATH, { id: 'not valid', isRead: true }),
    sendJson(store, 'POST', READ_PATH, { id: TREE_CHANGE_ID }),
    callWorker(store, 'POST', READ_PATH, { body: '{}' }),
    callWorker(store, 'DELETE', NOTIFICATIONS_PATH),
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual([
    HttpStatus.BAD_REQUEST,
    HttpStatus.BAD_REQUEST,
    HttpStatus.WRONG_KIND,
    HttpStatus.NOT_FOUND,
  ]);
});

async function kindsFor(store: MemoryStore, email: string): Promise<ReadonlyArray<unknown>> {
  const { body } = await notificationsFor(store, email);
  return listAt(body, 'notifications').map((notification) => valueAt(notification, 'kind'));
}

function mark(store: MemoryStore, id: string, isRead: boolean): Promise<WorkerAnswer> {
  return sendJson(store, 'POST', READ_PATH, { id, isRead });
}

function notificationsFor(store: MemoryStore, email: string): Promise<WorkerAnswer> {
  return callWorker(store, 'GET', NOTIFICATIONS_PATH, { email });
}

async function readIdsFor(store: MemoryStore, email: string): Promise<ReadonlyArray<unknown>> {
  const { body } = await notificationsFor(store, email);
  return listAt(body, 'readIds');
}

async function reviewLater(store: MemoryStore, id: string, status: string): Promise<void> {
  vi.setSystemTime(Date.now() + 1);
  await review(store, id, { mensagem: NOTE, status });
}

async function sentId(store: MemoryStore, email: string): Promise<string> {
  const { body } = await sendSuggestion(store, { mensagem: NOTE }, email);
  return String(valueAt(body, 'id'));
}

function storeOldMark({ entries }: MemoryStore): void {
  entries.set(`notification-mark:${RELATIVE_EMAIL}:${TREE_CHANGE_ID}`, {
    options: { metadata: { flag: 'unread', markedAt: '2026-11-30T10:00:00.000Z' } },
    text: '',
  });
}
