import { beforeEach, expect, test, vi } from 'vitest';
import type { ShownNotification } from '#source/client/notifications/notification-store';
import { setAccessRole } from '#source/client/access/access-role';
import { WindowName } from '#source/client/app/open-windows';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { dateNotices } from '#source/client/notifications/date-notices';
import { newsRow } from '#source/client/notifications/news-row';
import {
  markRead,
  PERSON_TARGET,
  refreshNotifications,
  setDateNotices,
  shownNotifications,
} from '#source/client/notifications/notification-store';
import { notificationsTexts } from '#source/client/texts/notifications-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { serveSlowly } from '#tests/client/access/fakes/slow-server';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const DATE_ID = '20300201-birth-grandfather';
const DAY_OF_BIRTH = new Date('2030-02-01T12:00:00Z');
const HOUR_IN_MILLISECONDS = 3_600_000;
const NEXT_DAY = new Date('2030-02-02T12:00:00Z');
const NEXT_WEEK = new Date('2030-02-08T12:00:00Z');
const update = { createdAt: DAY_OF_BIRTH.toISOString(), id: 'record', title: 'A new record' };

function ids(): ReadonlyArray<string> {
  return shownNotifications().map(({ id }) => id);
}

function setOwner(isOwner: boolean): void {
  setAccessRole(roleAs(isOwner ? AccessProfile.OWNER : AccessProfile.FAMILY, isOwner));
}

beforeEach(async () => {
  vi.useFakeTimers({ now: DAY_OF_BIRTH, toFake: ['Date'] });
  setFamily({ ...sampleFamily, updates: [update] });
  setOwner(false);
  setViewer('child');
  setDateNotices(dateNotices);
  serveWorker(RELATIVE_EMAIL);
  await refreshNotifications();
});

test('puts the date of today first until the day ends', () => {
  const [first] = shownNotifications();
  expect(first).toMatchObject({
    id: DATE_ID,
    target: { name: PERSON_TARGET, value: 'grandfather' },
  } satisfies Partial<ShownNotification>);
  expect(shownNotifications().map((news) => newsRow(news, new Date()).moment)).toContain(
    notificationsTexts.today,
  );
  vi.setSystemTime(NEXT_DAY);
  expect(ids()).toStrictEqual([update.id]);
});

test('tells a date only to who is near it, and to the owner', () => {
  setViewer('aunt');
  expect(ids()).toStrictEqual([update.id]);
  setViewer(null);
  expect(ids()).toStrictEqual([update.id]);
  setOwner(true);
  expect(ids()).toContain(DATE_ID);
});

test('keeps a date as read', async () => {
  await expect(markRead(DATE_ID, true)).resolves.toBe(true);
  expect(shownNotifications().at(0)?.isRead).toBe(true);
});

test('takes the owner to the summary of the week', async () => {
  const store = memoryStore();
  await sendSuggestion(store, { autor: 'Eva', mensagem: 'A new photo.' });
  vi.setSystemTime(NEXT_WEEK);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await refreshNotifications();
  const summary = shownNotifications().find(({ id }) => id === 'week-summary-2030-02-03');
  expect(summary?.title).toBe(notificationsTexts.weekSummary);
  expect(summary?.target).toStrictEqual({ name: WindowName.WEEK_SUMMARY, value: '' });
});

test('counts the moment of a choice by the clock of the server', async () => {
  const serverTime = Date.now() + HOUR_IN_MILLISECONDS;
  const now = new Date(serverTime).toISOString();
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ now, ok: true, readIds: [] })));
  await refreshNotifications();
  const { answers, request } = serveSlowly();
  const saved = markRead('clue', true);
  await settledAnswers();
  const bodies = request.mock.calls.map(([, options]) => options?.body);
  expect(bodies).toStrictEqual([JSON.stringify({ id: 'clue', isRead: true, markedAt: now })]);
  answers.pop()?.(Response.json({ ok: true }));
  await expect(saved).resolves.toBe(true);
});

test('waits for the clock of the server before the first choice', async () => {
  vi.resetModules();
  const store = await import('#source/client/notifications/notification-store');
  const serverTime = Date.now() + HOUR_IN_MILLISECONDS;
  const { answers, request } = serveSlowly();
  const saved = store.markRead('clue', true);
  expect(request).toHaveBeenCalledOnce();
  answers.pop()?.(Response.json({ now: new Date(serverTime).toISOString(), ok: true }));
  await settledAnswers();
  const moment = new Date(serverTime).toISOString();
  const [, [, options] = []] = request.mock.calls;
  expect(options?.body).toBe(JSON.stringify({ id: 'clue', isRead: true, markedAt: moment }));
  answers.pop()?.(Response.json({ ok: true }));
  await expect(saved).resolves.toBe(true);
});

test('keeps the newest list when an older answer comes last', async () => {
  vi.resetModules();
  const { setFamily: setFreshFamily } = await import('#source/client/family/family-store');
  setFreshFamily({ ...sampleFamily, updates: [{ ...update, id: 'clue' }] });
  const store = await import('#source/client/notifications/notification-store');
  const { answers } = serveSlowly();
  const loads = [store.refreshNotifications(), store.refreshNotifications()];
  const [older, newer] = answers.splice(0);
  const now = new Date().toISOString();
  newer?.(Response.json({ now, ok: true, readIds: ['clue'] }));
  await settledAnswers();
  const unread = store.unreadCount();
  older?.(Response.json({ now, ok: true, readIds: [] }));
  await Promise.all(loads);
  expect(store.unreadCount()).toBe(unread);
});

test('uses the clock of another load when the last one fails', async () => {
  vi.resetModules();
  const store = await import('#source/client/notifications/notification-store');
  const { answers, request } = serveSlowly();
  const loads = [store.refreshNotifications(), store.refreshNotifications()];
  const saved = store.markRead('clue', true);
  const [first, second] = answers.splice(0);
  first?.(Response.json({ now: new Date().toISOString(), ok: true }));
  await settledAnswers();
  second?.(new Response(null, { status: 500 }));
  await expect(Promise.all(loads)).resolves.toStrictEqual([true, false]);
  await settledAnswers();
  expect(request).toHaveBeenCalledTimes(loads.length + 1);
  answers.pop()?.(Response.json({ ok: true }));
  await expect(saved).resolves.toBe(true);
});
