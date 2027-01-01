import { beforeEach, expect, test, vi } from 'vitest';
import type { ShownNotification } from '#source/client/notifications/notification-store';
import { setAccessRole } from '#source/client/access/access-role';
import { WindowName } from '#source/client/app/open-windows';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { dateNotices } from '#source/client/notifications/date-notices';
import {
  markRead,
  PERSON_TARGET,
  refreshNotifications,
  setDateNotices,
  shownNotifications,
} from '#source/client/notifications/notification-store';
import { notificationListHtml } from '#source/client/notifications/notifications-markup';
import { notificationsTexts } from '#source/client/texts/notifications-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const DATE_ID = '20300201-birth-grandfather';
const DAY_OF_BIRTH = new Date('2030-02-01T12:00:00Z');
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
  expect(notificationListHtml(shownNotifications(), 1, new Date())).toContain(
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
