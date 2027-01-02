import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { AccessAction, accessChangeOrNull } from '#source/infrastructure/access-log';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';
import { askSite, linkedStore } from '#tests/support/member-site';
import { ADMINISTRATOR_EMAIL, listAt } from '#tests/support/worker-calls';

const EMAILS_PATH = '/api/access-emails';
const FRIEND_EMAIL = 'friend@example.test';
const FRIEND_PATH = `${EMAILS_PATH}/${FRIEND_EMAIL}`;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

test('keeps who changed what in the accesses, the newest first', async () => {
  const store = linkedStore('aunt');
  const send = async (method: string, path: string, body: JsonRecord = {}): Promise<void> => {
    const { response } = await askSite(store, path, { body, email: ADMINISTRATOR_EMAIL, method });
    expect(response.ok).toBe(true);
    vi.setSystemTime(Date.now() + 1);
  };
  const family = { ...startProfiles.family, canSend: false };
  await send('POST', EMAILS_PATH, { email: FRIEND_EMAIL, profile: AccessProfile.FAMILY });
  await send('PATCH', FRIEND_PATH, { personId: 'father' });
  await send('PATCH', FRIEND_PATH, { profile: AccessProfile.ADMINISTRATOR });
  await send('PUT', '/api/access-profiles/family', family);
  await send('DELETE', FRIEND_PATH);
  const { body } = await askSite(store, EMAILS_PATH, { email: ADMINISTRATOR_EMAIL });
  const friend = { by: ADMINISTRATOR_EMAIL, email: FRIEND_EMAIL };
  expect(listAt(body, 'log')).toMatchObject([
    { ...friend, action: AccessAction.REMOVED },
    {
      action: AccessAction.PERMISSIONS,
      after: family,
      before: startProfiles.family,
      value: AccessProfile.FAMILY,
    },
    { ...friend, action: AccessAction.PROFILE, value: AccessProfile.ADMINISTRATOR },
    { ...friend, action: AccessAction.LINKED, value: 'father' },
    { ...friend, action: AccessAction.ADDED, value: AccessProfile.FAMILY },
  ]);
});

test('skips a change that cannot be read', () => {
  expect(accessChangeOrNull(null)).toBeNull();
  expect(accessChangeOrNull({ action: 'other' })).toBeNull();
});
