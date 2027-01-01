import { expect, test } from 'vitest';
import type { AccessEmail } from '#source/client/access/access-client';
import { emailsById, sortedEmails } from '#source/client/access/access-order';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { sampleFamily } from '#tests/support/sample-family';

function entry(name: string, profile: AccessProfile, isOnline = false): AccessEmail {
  return {
    addedAt: null,
    addedBy: null,
    branches: [],
    email: `${name}@example.test`,
    expiresAt: null,
    hasCalendarLink: false,
    id: name,
    isOnline,
    lastSeenAt: null,
    personId: null,
    profile,
    sessionEndsAt: null,
  };
}

test('puts the administrators first and sorts each group by name, online or not', () => {
  setFamily(sampleFamily);
  const emails = emailsById([
    entry('zoe', AccessProfile.FAMILY, true),
    entry('bia', AccessProfile.GUEST),
    entry('rui', AccessProfile.ADMINISTRATOR, true),
    entry('ana', AccessProfile.ADMINISTRATOR),
    entry('sol', AccessProfile.OWNER),
  ]);
  expect(sortedEmails(emails).map(({ id }) => id)).toStrictEqual([
    'sol',
    'ana',
    'rui',
    'bia',
    'zoe',
  ]);
});

test('puts who is looking before everyone', () => {
  setFamily(sampleFamily);
  setViewer('aunt');
  const own = { ...entry('zoe', AccessProfile.ADMINISTRATOR), personId: 'aunt' };
  const emails = emailsById([entry('sol', AccessProfile.OWNER), own]);
  expect(sortedEmails(emails).map(({ id }) => id)).toStrictEqual(['zoe', 'sol']);
  setViewer(null);
});
