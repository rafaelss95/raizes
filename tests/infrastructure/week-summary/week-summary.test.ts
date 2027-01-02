import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { NoticeReaders, WeekNotice } from '#source/infrastructure/week-summary/week-notices';
import type { MemoryStore } from '#tests/support/memory-store';
import { screenText } from '#source/client/texts/failures-texts';
import { brokenNoticeText, copy, privateNoticesText } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { storeFailure } from '#source/infrastructure/stored-failures';
import { weekMessage } from '#source/infrastructure/week-summary/week-message';
import { WeekPart } from '#source/infrastructure/week-summary/week-notices';
import { isEmptySummary, weekSummary } from '#source/infrastructure/week-summary/week-summary';
import { FailureOrigin } from '#source/infrastructure/wire-format';
import worker from '#source/infrastructure/worker';
import { mailEnvironment } from '#tests/support/mail-environment';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  RELATIVE_EMAIL,
  review,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const LAST_WEEK = '2026-12-23T12:00:00.000Z';
const LONG_AGO = '2026-11-01T12:00:00.000Z';
const NOW = new Date('2026-12-31T12:00:00.000Z');
const SUMMARY_ADDRESS = 'http://localhost/api/week-summary';
const WAITING_COUNT = 2;
const delivery = {
  isTest: false,
  recipient: ADMINISTRATOR_EMAIL,
  sender: 'tree@example.test',
  siteAddress: 'https://tree.example.test',
};
const environment = mailEnvironment(memoryStore(), ADMINISTRATOR_EMAIL);
const quietNews = { suggestions: [], treeItems: [] };

function noticeOf(notice: Omit<WeekNotice, 'lastAt'>): WeekNotice {
  return { ...notice, lastAt: notice.firstAt };
}

function readersOf(brokenNotices: Notices, strangeNotices: Notices): NoticeReaders {
  return {
    [WeekPart.BROKEN]: [(): Promise<Notices> => Promise.resolve(brokenNotices)],
    [WeekPart.STRANGE]: [(): Promise<Notices> => Promise.resolve(strangeNotices)],
  };
}

async function bellNews(store: MemoryStore): Promise<unknown> {
  const { body } = await callWorker(store, 'GET', '/api/notifications', {
    email: ADMINISTRATOR_EMAIL,
  });
  return valueAt(body, 'weekSummary');
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

test('shows the owner what entered in the week and what waits, and nobody else', async () => {
  const store = memoryStore();
  for (const message of ['Asked', 'Approved', 'Pending']) {
    await sendSuggestion(store, { autor: 'Eva', mensagem: message, pessoaNome: 'Beto' });
  }
  const asked = String(valueAt(storedRecord(store, 'Asked'), 'id'));
  const approved = String(valueAt(storedRecord(store, 'Approved'), 'id'));
  await review(store, asked, { mensagem: 'Who?', status: 'aguardando' });
  await review(store, approved, { status: 'aprovada' });
  const news = [
    { createdAt: LAST_WEEK, id: 'inside', title: null },
    { createdAt: LONG_AGO, id: 'old', title: 'Old' },
  ];
  const answer = await worker.fetch(
    new Request(SUMMARY_ADDRESS),
    mailEnvironment(store, ADMINISTRATOR_EMAIL, news),
  );
  const body: unknown = await answer.json();
  expect(body).toMatchObject({ addedIds: ['inside'], broken: [], strange: [] });
  const waiting = valueAt(body, 'waiting');
  expect(waiting).toHaveLength(WAITING_COUNT);
  expect(waiting).toContainEqual(expect.objectContaining({ id: approved, isApproved: true }));
  const relative = await callWorker(store, 'GET', '/api/week-summary', { email: RELATIVE_EMAIL });
  expect(relative.response.status).toBe(HttpStatus.UNAUTHORIZED);
});

test('joins what broke and what looks strange in the week, and hides a private title', async () => {
  const brokenNotices = [
    noticeOf({
      firstAt: LAST_WEEK,
      id: 'photo',
      isPrivate: false,
      title: 'The photo did not open',
    }),
    noticeOf({ firstAt: LONG_AGO, id: 'old', isPrivate: false, title: 'Old failure' }),
  ];
  const strangeNotices = [
    noticeOf({ firstAt: LAST_WEEK, id: 'age', isPrivate: true, title: 'Eva is too young' }),
  ];
  const summary = await weekSummary(
    environment,
    quietNews,
    readersOf(brokenNotices, strangeNotices),
  );
  expect(isEmptySummary(summary)).toBe(false);
  const { html, text } = weekMessage(summary, delivery);
  for (const letter of [html, text]) {
    expect(letter).toContain('The photo did not open');
    expect(letter).toContain(privateNoticesText(1, 0));
    expect(letter).toContain('https://tree.example.test/?week-summary');
    expect(letter).not.toContain('Old failure');
    expect(letter).not.toContain('Eva');
    expect(letter).not.toContain(copy.weekSummary.added);
  }
});

test('tells what broke in the site, from the list of failures', async () => {
  const store = memoryStore();
  vi.setSystemTime(new Date(LAST_WEEK));
  await storeFailure(environmentFor(store, ADMINISTRATOR_EMAIL), {
    device: '',
    message: 'Broken',
    name: 'TypeError',
    origin: FailureOrigin.PAGE,
    places: [],
    screen: 'map',
    version: '1',
  });
  vi.setSystemTime(NOW);
  const { body } = await callWorker(store, 'GET', '/api/week-summary', {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(valueAt(body, 'broken')).toMatchObject([
    { title: brokenNoticeText(screenText('map'), 1) },
  ]);
});

test('keeps the bell quiet about an empty week, and about what came after it', async () => {
  const store = memoryStore();
  await expect(bellNews(store)).resolves.toBeNull();
  await sendSuggestion(store, { autor: 'Eva', mensagem: 'Late' });
  await expect(bellNews(store)).resolves.toBeNull();
  vi.setSystemTime(new Date('2027-01-03T12:00:00.000Z'));
  await expect(bellNews(store)).resolves.toStrictEqual({
    createdAt: '2027-01-03T12:00:00.000Z',
    id: 'week-summary-2027-01-03',
  });
});

test('keeps the bell working when the summary fails', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const failing = {
    ...mailEnvironment(memoryStore(), ADMINISTRATOR_EMAIL),
    ASSETS: { fetch: (): Promise<Response> => Promise.reject(new TypeError('No files.')) },
  };
  const answer = await worker.fetch(new Request('http://localhost/api/notifications'), failing);
  await expect(answer.json()).resolves.toMatchObject({ ok: true, weekSummary: null });
  expect(log).toHaveBeenCalledOnce();
  log.mockRestore();
});

type Notices = ReadonlyArray<WeekNotice>;
