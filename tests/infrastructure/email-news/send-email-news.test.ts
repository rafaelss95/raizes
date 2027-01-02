import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { copy, emailNewsTreeText, newSuggestionText, questionText } from '#source/copy';
import { MailRefusedError } from '#source/errors/mail-refused-error';
import { sendEmailNews } from '#source/infrastructure/email-news/send-email-news';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import worker from '#source/infrastructure/worker';
import { mailEnvironment, OPEN_TITLE, recentNews } from '#tests/support/mail-environment';
import {
  letterRecipients,
  letterTexts,
  mailServer,
  restartMailServer,
} from '#tests/support/mail-server';
import { memoryStore } from '#tests/support/memory-store';
import { siteAssets } from '#tests/support/site-assets';
import { birthEdit, entryOf } from '#tests/support/tree-entries';
import {
  ADMINISTRATOR_EMAIL,
  RELATIVE_EMAIL,
  review,
  sendJson,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const DAY_IN_MILLISECONDS = 86_400_000;
const LONG_NEWS_COUNT = 10;
const OLD_DAY_COUNT = 31;
const PRIVATE_NOTE = 'A private note';
const SHOWN_NEWS_COUNT = 7;
const SUNDAY_NOON = new Date('2026-12-06T12:00:00.000Z');
const both = [ADMINISTRATOR_EMAIL, RELATIVE_EMAIL];

beforeEach(() => {
  restartMailServer();
  vi.useFakeTimers({ now: SUNDAY_NOON, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

function send(store: MemoryStore, changes: Partial<Environment> = {}): Promise<void> {
  return sendEmailNews({ ...mailEnvironment(store, RELATIVE_EMAIL), ...changes });
}

test('sends each relative the news once, on the schedule of the Worker', async () => {
  const store = memoryStore();
  const environment = mailEnvironment(store, RELATIVE_EMAIL);
  await worker.scheduled({ scheduledTime: SUNDAY_NOON.getTime() }, environment);
  expect(letterRecipients()).toStrictEqual(both);
  for (const text of letterTexts()) {
    expect(text).toContain(OPEN_TITLE);
    expect(text).toContain(emailNewsTreeText(1, 1));
    expect(text).toContain('https://tree.example.test/?notifications');
  }
  await worker.scheduled({ scheduledTime: SUNDAY_NOON.getTime() }, environment);
  expect(mailServer.letters).toHaveLength(both.length);
});

test('sends only what is new since the last summary', async () => {
  const store = memoryStore();
  await send(store);
  restartMailServer();
  const createdAt = new Date().toISOString();
  const later = [...recentNews(), { createdAt, id: 'later', title: 'Later' }];
  await sendEmailNews(mailEnvironment(store, RELATIVE_EMAIL, later));
  expect(letterRecipients()).toStrictEqual([RELATIVE_EMAIL]);
  const [text] = letterTexts();
  expect(text).toContain('Later');
  expect(text).not.toContain(OPEN_TITLE);
});

test('writes a repeated title once and counts what does not fit', async () => {
  const createdAt = new Date().toISOString();
  const news = Array.from({ length: LONG_NEWS_COUNT }, (_entry, index) => ({
    createdAt,
    id: `news-${String(index)}`,
    title: `Title ${String(Math.max(index, 1))}.`,
  }));
  await sendEmailNews(mailEnvironment(memoryStore(), RELATIVE_EMAIL, news));
  const [text = ''] = letterTexts();
  expect(text.match(/- Title 1\./gu)).toHaveLength(1);
  expect(text).toContain(emailNewsTreeText(LONG_NEWS_COUNT - SHOWN_NEWS_COUNT, 1));
});

test('sends nothing without news', async () => {
  const old = new Date(Date.now() - OLD_DAY_COUNT * DAY_IN_MILLISECONDS).toISOString();
  const quiet = [[], null, 'news', [{ id: 'dateless' }], [{ createdAt: old, id: 'old' }]];
  for (const news of quiet) {
    await sendEmailNews(mailEnvironment(memoryStore(), RELATIVE_EMAIL, news));
  }
  const missing = {
    fetch: (): Promise<Response> =>
      Promise.resolve(new Response('[]', { status: HttpStatus.NOT_FOUND })),
  };
  await send(memoryStore(), { ASSETS: missing });
  expect(mailServer.lines).toStrictEqual([]);
});

test('stays off until the sender, the password, and the address are set', async () => {
  const incompleteSettings = [
    { EMAIL_APP_PASSWORD: ' ' },
    { EMAIL_SENDER: '' },
    { EMAIL_SENDER: 'tree' },
  ];
  for (const changes of incompleteSettings) {
    await send(memoryStore(), changes);
  }
  expect(mailServer.lines).toStrictEqual([]);
});

test('leaves out who stopped it, guests, and who left the list', async () => {
  const store = memoryStore();
  store.entries.set('acesso:guest@example.test', { text: '{"kind":"guest"}' });
  await sendJson(store, 'POST', '/api/email-news', { isOn: false });
  await send(store);
  expect(letterRecipients()).toStrictEqual([ADMINISTRATOR_EMAIL]);
  await sendJson(store, 'POST', '/api/email-news', { isOn: true });
  await send(store);
  expect(letterRecipients()).toStrictEqual(both);
  await sendJson(store, 'DELETE', `/api/access-emails/${RELATIVE_EMAIL}`, {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(store.entries.has(`email-news-told:${RELATIVE_EMAIL}`)).toBe(false);
});

test('leaves out what the person already read or did', async () => {
  const store = memoryStore();
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: 'aunt' });
  await sendJson(store, 'POST', '/api/notifications/read', { id: 'record', isRead: true });
  await send(store);
  expect(letterRecipients()).toStrictEqual([ADMINISTRATOR_EMAIL]);
});

test('counts the suggestions without a name or a message', async () => {
  const store = memoryStore();
  await sendSuggestion(store, { autor: 'Eva', mensagem: PRIVATE_NOTE, pessoaNome: 'Beto Lago' });
  const id = String(valueAt(storedRecord(store, PRIVATE_NOTE), 'id'));
  await review(store, id, { mensagem: PRIVATE_NOTE, status: 'aguardando' });
  await sendSuggestion(store, { autor: 'Eva', mensagem: 'Another', pessoaNome: 'Beto Lago' });
  await sendEmailNews(mailEnvironment(store, RELATIVE_EMAIL, []));
  const [toAdministrator = '', toRelative = ''] = letterTexts();
  expect(toAdministrator).toContain(newSuggestionText(1));
  expect(toRelative).toContain(questionText(1));
  expect(toRelative).not.toContain(copy.emailNews.tree);
  for (const text of [toAdministrator, toRelative]) {
    expect(text).not.toMatch(/Eva|Beto|private/u);
  }
});

test('counts a change made in the page, for who made it only in the summary of the week', async () => {
  const store = memoryStore();
  const createdAt = new Date().toISOString();
  const entry = entryOf(1, birthEdit, { createdAt, email: ADMINISTRATOR_EMAIL });
  store.entries.set('tree-changes', { text: JSON.stringify({ entries: [entry] }) });
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: 'father' });
  const environment = { ...mailEnvironment(store, RELATIVE_EMAIL), ASSETS: siteAssets() };
  await sendEmailNews(environment);
  expect(letterRecipients()).toStrictEqual(both);
  const [toOwner, toRelative] = letterTexts();
  expect(toOwner).toContain(copy.weekSummary.greeting);
  expect(toRelative).toContain(copy.emailNews.greeting);
  for (const text of [toOwner, toRelative]) {
    expect(text).toContain(emailNewsTreeText(1, 0));
    expect(text).not.toContain('1931');
  }
});

test('goes on to the next relative after a refusal, and tries the first again later', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  mailServer.failure = ADMINISTRATOR_EMAIL;
  await send(store);
  expect(letterRecipients()).toStrictEqual([RELATIVE_EMAIL]);
  expect(log).toHaveBeenCalledExactlyOnceWith(expect.any(MailRefusedError));
  expect(String(log.mock.calls)).not.toContain(ADMINISTRATOR_EMAIL);
  restartMailServer();
  await send(store);
  expect(letterRecipients()).toStrictEqual([ADMINISTRATOR_EMAIL]);
  log.mockRestore();
});
