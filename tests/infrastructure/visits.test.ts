import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { StoredAccess } from '#source/infrastructure/access-profile';
import type { Presence } from '#source/infrastructure/visits';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';
import { presenceOf, recordVisit } from '#source/infrastructure/visits';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  RELATIVE_EMAIL,
} from '#tests/support/worker-calls';

const ACCESS_PATH = '/api/access';
const EMAILS_PATH = '/api/access-emails';
const GUEST_EMAIL = 'guest@example.test';
const DAY_IN_HOURS = 24;
const HOUR_IN_MILLISECONDS = 3_600_000;
const MINUTE_IN_MILLISECONDS = 60_000;
const NOW = Date.parse('2026-05-06T12:00:00.000Z');
const ONLINE_MINUTES = 9;
const AWAY_MINUTES = 11;
const WRITE_COUNT_WITH_RETURN = 2;
const WRITE_COUNT_WITH_SIGN_IN = 3;
const VISIT_KEY = `access-visit:${RELATIVE_EMAIL}`;
const family: StoredAccess = { expiresAt: null, hasEnded: false, profile: AccessProfile.FAMILY };
const guest: StoredAccess = { expiresAt: null, hasEnded: false, profile: AccessProfile.GUEST };
const visitor = {
  email: RELATIVE_EMAIL,
  endsAt: NOW + DAY_IN_HOURS * HOUR_IN_MILLISECONDS,
  signedInAt: NOW,
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function wait(minuteCount: number): void {
  vi.setSystemTime(Date.now() + minuteCount * MINUTE_IN_MILLISECONDS);
}

function instantIn(hourCount: number): string {
  return new Date(NOW + hourCount * HOUR_IN_MILLISECONDS).toISOString();
}

test('shows everyone who is online, of every kind, only to the administrator', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, {
    text: JSON.stringify({ expiresAt: null, profile: AccessProfile.GUEST }),
  });
  await callWorker(store, 'GET', ACCESS_PATH, { email: GUEST_EMAIL });
  await callWorker(store, 'GET', ACCESS_PATH, { email: RELATIVE_EMAIL });
  await callWorker(store, 'GET', ACCESS_PATH, { email: ADMINISTRATOR_EMAIL });
  const list = await callWorker(store, 'GET', EMAILS_PATH, { email: ADMINISTRATOR_EMAIL });
  const relative = await callWorker(store, 'GET', EMAILS_PATH, { email: RELATIVE_EMAIL });
  const visit = await callWorker(store, 'GET', EMAILS_PATH, { email: GUEST_EMAIL });
  expect(list.body).toMatchObject({
    emails: [
      { email: ADMINISTRATOR_EMAIL, isOnline: true },
      { email: GUEST_EMAIL, isOnline: true, sessionEndsAt: instantIn(GUEST_SESSION_IN_HOURS) },
      { email: RELATIVE_EMAIL, isOnline: true, sessionEndsAt: instantIn(DAY_IN_HOURS) },
    ],
  });
  expect(relative.response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(visit.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(relative.text + visit.text).not.toContain('lastSeenAt');
});

test('says that someone who never came has not come', async () => {
  const environment = environmentFor(memoryStore(), '');
  await expect(presenceOf(environment, RELATIVE_EMAIL, family)).resolves.toStrictEqual({
    isOnline: false,
    lastSeenAt: null,
    sessionEndsAt: null,
  });
});

test('counts as online who used the site in the last ten minutes', async () => {
  const environment = environmentFor(memoryStore(), '');
  await recordVisit(environment, visitor);
  wait(ONLINE_MINUTES);
  await expect(presenceOf(environment, RELATIVE_EMAIL, family)).resolves.toMatchObject({
    isOnline: true,
  });
  wait(AWAY_MINUTES - ONLINE_MINUTES);
  await expect(presenceOf(environment, RELATIVE_EMAIL, family)).resolves.toStrictEqual({
    isOnline: false,
    lastSeenAt: instantIn(0),
    sessionEndsAt: instantIn(DAY_IN_HOURS),
  });
});

test('ends the session of a guest with the visit or the invitation, whichever comes first', async () => {
  const environment = environmentFor(memoryStore(), '');
  await recordVisit(environment, visitor);
  const read = (access: Partial<StoredAccess>): Promise<Presence> =>
    presenceOf(environment, RELATIVE_EMAIL, { ...guest, ...access });
  await expect(read({})).resolves.toMatchObject({
    sessionEndsAt: instantIn(GUEST_SESSION_IN_HOURS),
  });
  await expect(read({ expiresAt: instantIn(1) })).resolves.toMatchObject({
    sessionEndsAt: instantIn(1),
  });
  await expect(read({ hasEnded: true })).resolves.toMatchObject({
    isOnline: false,
    sessionEndsAt: null,
  });
});

test('writes little, and at once after a new sign-in', async () => {
  const store = memoryStore();
  const environment = environmentFor(store, '');
  const put = vi.spyOn(store, 'put');
  await recordVisit(environment, visitor);
  wait(1);
  await recordVisit(environment, visitor);
  expect(put).toHaveBeenCalledOnce();
  wait(ONLINE_MINUTES);
  await recordVisit(environment, visitor);
  expect(put).toHaveBeenCalledTimes(WRITE_COUNT_WITH_RETURN);
  await recordVisit(environment, { ...visitor, signedInAt: Date.now() });
  expect(put).toHaveBeenCalledTimes(WRITE_COUNT_WITH_SIGN_IN);
  expect([...store.entries.keys()].filter((key) => key === VISIT_KEY)).toHaveLength(1);
});

test('does not write again what another place has just written', async () => {
  const store = memoryStore();
  store.entries.set(VISIT_KEY, {
    text: JSON.stringify({ endsAt: visitor.endsAt, seenAt: NOW, signedInAt: NOW }),
  });
  const put = vi.spyOn(store, 'put');
  await recordVisit(environmentFor(store, ''), visitor);
  expect(put).not.toHaveBeenCalled();
});

test('lets the person in when the visit cannot be written', async () => {
  const store = memoryStore();
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  const failure = new TypeError('The daily limit was reached.');
  vi.spyOn(store, 'put').mockRejectedValue(failure);
  const { response } = await callWorker(store, 'GET', ACCESS_PATH);
  expect(response.status).toBe(HttpStatus.SUCCESS);
  expect(logged).toHaveBeenCalledWith(failure);
});

test('forgets the visit with the access', async () => {
  const store = memoryStore();
  await callWorker(store, 'GET', ACCESS_PATH);
  expect(store.entries.has(VISIT_KEY)).toBe(true);
  await callWorker(store, 'DELETE', `${EMAILS_PATH}/${RELATIVE_EMAIL}`, {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(store.entries.has(VISIT_KEY)).toBe(false);
});
