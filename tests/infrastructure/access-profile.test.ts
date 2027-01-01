import { expect, test } from 'vitest';
import { AccessProfile, sentAccess, storedAccess } from '#source/infrastructure/access-profile';

test.each([
  ['{}', AccessProfile.FAMILY],
  ['{"kind":"family"}', AccessProfile.FAMILY],
  ['{"expiresAt":null,"kind":"guest"}', AccessProfile.GUEST],
  ['{"profile":"administrator"}', AccessProfile.ADMINISTRATOR],
])('reads the profile of the stored entry %s', (text, profile) => {
  expect(storedAccess(text)).toStrictEqual({ expiresAt: null, hasEnded: false, profile });
});

test.each(['{"profile":"owner"}', '{"kind":null}', '{"profile":"friend"}'])(
  'gives no more than a visit to the stored entry %s',
  (text) => {
    expect(storedAccess(text)).toMatchObject({ profile: AccessProfile.GUEST });
  },
);

test('never accepts the profile of the owner from a request', () => {
  expect(sentAccess({ profile: AccessProfile.OWNER })).toBeNull();
  expect(sentAccess({ kind: AccessProfile.FAMILY })).toBeNull();
  expect(sentAccess({ profile: AccessProfile.GUEST })).toBeNull();
  expect(sentAccess({ profile: AccessProfile.ADMINISTRATOR })).toStrictEqual({
    expiresAt: null,
    profile: AccessProfile.ADMINISTRATOR,
  });
});
