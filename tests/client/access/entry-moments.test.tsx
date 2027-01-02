import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import {
  accessTexts,
  endsInText,
  inviteEndsInText,
  onlineCountText,
  savedTermText,
  seenText,
  sessionEndsInText,
} from '#source/client/texts/access-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { openAccess, startAccessPage } from '#tests/client/access/fakes/access-page';
import { windowText } from '#tests/client/windows/served-screen';

const HOUR_IN_MILLISECONDS = 3_600_000;
const INVITE_HOURS = 30;
const SESSION_HOURS = 5;
const SHORT_HOURS = 2;
const NOW = Date.parse('2026-03-05T15:00:00.000Z');
const owner = {
  addedAt: null,
  addedBy: null,
  email: 'owner@example.test',
  id: '0a0a0a0a0a0a',
  personId: null,
  profile: AccessProfile.OWNER,
};
const friend = {
  addedAt: '2026-03-04T15:00:00.000Z',
  addedBy: owner.email,
  email: 'friend@example.test',
  id: '0b0b0b0b0b0b',
  personId: 'aunt',
  profile: AccessProfile.FAMILY,
};
const guest = { ...friend, personId: null, profile: AccessProfile.GUEST };

function instantIn(hourCount: number): string {
  return new Date(NOW + hourCount * HOUR_IN_MILLISECONDS).toISOString();
}

async function shownWith(
  emails: ReadonlyArray<Readonly<Record<string, unknown>>>,
  shown = '',
): Promise<string> {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ emails, log: [], ok: true })));
  await openAccess(shown);
  return windowText();
}

beforeEach(async () => {
  await startAccessPage();
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

test('shows one row for each person, with the name, the e-mail, and the kind', async () => {
  const text = await shownWith([owner, friend, { ...guest, id: '0c0c0c0c0c0c' }]);
  expect(text).toContain(accessProfileTexts[AccessProfile.OWNER]);
  expect(text).toContain(`Eva do Bosque${friend.email}`);
  expect(text).toContain(accessProfileTexts[AccessProfile.GUEST]);
});

test('says that the list is empty', async () => {
  await expect(shownWith([])).resolves.toContain(accessTexts.emptyList);
});

test('counts who is online and says when the others came', async () => {
  const text = await shownWith([
    { ...friend, isOnline: true, lastSeenAt: instantIn(0) },
    { ...owner, lastSeenAt: instantIn(-SESSION_HOURS) },
  ]);
  expect(text).toContain(onlineCountText(1));
  expect(text).toContain(accessTexts.online);
  expect(text).toContain(seenText(SESSION_HOURS * HOUR_IN_MILLISECONDS));
});

test('tells how long the invitation and the session last', async () => {
  const text = await shownWith([
    {
      ...guest,
      expiresAt: instantIn(INVITE_HOURS),
      lastSeenAt: instantIn(0),
      sessionEndsAt: instantIn(SHORT_HOURS),
    },
  ]);
  expect(text).toContain(inviteEndsInText(INVITE_HOURS * HOUR_IN_MILLISECONDS));
  expect(text).toContain(sessionEndsInText(SHORT_HOURS * HOUR_IN_MILLISECONDS));
  expect(text).toContain('1 dia e 6 h');
});

test.each([
  { changes: {}, expected: accessTexts.pendingInvite, name: 'waits' },
  { changes: { expiresAt: instantIn(-1) }, expected: accessTexts.inviteEnded, name: 'has ended' },
  {
    changes: { expiresAt: instantIn(-1), lastSeenAt: instantIn(-SHORT_HOURS) },
    expected: accessTexts.inviteEnded,
    name: 'has ended after a visit',
  },
])('says in the list that an invitation $name', async ({ changes, expected }) => {
  await expect(shownWith([{ ...guest, ...changes }])).resolves.toContain(expected);
});

test.each([
  {
    changes: {},
    expected: [accessTexts.waiting, accessTexts.openTerm],
    name: 'an open invitation',
  },
  {
    changes: { expiresAt: '2026-03-04T15:00:00.000Z', lastSeenAt: instantIn(-SHORT_HOURS) },
    expected: [accessTexts.accepted, accessTexts.inviteEnded, savedTermText('04/03/2026', true)],
    name: 'an invitation that has ended',
  },
  {
    changes: { expiresAt: '2999-03-04T15:00:00.000Z' },
    expected: [savedTermText('04/03/2999', false)],
    name: 'an invitation that runs',
  },
])('shows a guest with $name', async ({ changes, expected }) => {
  const text = await shownWith([{ ...guest, ...changes }], guest.id);
  expect(expected.filter((each) => !text.includes(each))).toStrictEqual([]);
  expect(screen.queryByRole('combobox', { name: accessTexts.person })).not.toBeInTheDocument();
});

test.each([
  {
    changes: { isOnline: true, lastSeenAt: instantIn(0), sessionEndsAt: instantIn(SESSION_HOURS) },
    expected: [accessTexts.online, endsInText(SESSION_HOURS * HOUR_IN_MILLISECONDS)],
    name: 'during',
  },
  {
    changes: { lastSeenAt: instantIn(-SESSION_HOURS) },
    expected: [accessTexts.closedSession, seenText(SESSION_HOURS * HOUR_IN_MILLISECONDS)],
    name: 'after',
  },
])('shows the visit and the session of a person $name it', async ({ changes, expected }) => {
  const text = await shownWith([{ ...friend, ...changes }], friend.id);
  expect(expected.filter((each) => !text.includes(each))).toStrictEqual([]);
});

test('keeps a linked person who has died', async () => {
  await shownWith([{ ...friend, personId: 'grandfather' }], friend.id);
  expect(screen.getByRole('combobox', { name: accessTexts.person })).toHaveTextContent('Gil Lago');
});

test('forgets a linked person who left the tree', async () => {
  await shownWith([{ ...friend, personId: 'stranger' }], friend.id);
  expect(screen.getByRole('combobox', { name: accessTexts.person })).toHaveTextContent(
    accessTexts.choosePerson,
  );
});

test('says when an e-mail was added, and by whom when it is known', async () => {
  const text = await shownWith([friend], friend.id);
  expect(text).toContain(`${accessTexts.addedAt} 04/03/2026 ${accessTexts.addedBy} owner@`);
});

test('says only when an e-mail was added when nobody knows by whom', async () => {
  const text = await shownWith([{ ...friend, addedBy: null }], friend.id);
  expect(text).toContain(`${accessTexts.addedAt} 04/03/2026`);
  expect(text).not.toContain(` ${accessTexts.addedBy} owner@`);
});

test('shows what people typed as text', async () => {
  const email = `"<img/src='x'>&"@example.test`;
  const text = await shownWith([{ ...guest, addedBy: email, email }], guest.id);
  expect(text).toContain(email);
  expect(within(screen.getByRole('dialog')).queryByRole('img')).not.toBeInTheDocument();
});
