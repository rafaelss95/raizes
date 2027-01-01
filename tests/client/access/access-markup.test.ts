import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { AccessEmail } from '#source/client/access/access-client';
import {
  accessDialogHtml,
  addFormHtml,
  confirmationHtml,
  emailListHtml,
  entryFootHtml,
  entryHtml,
  loadingHtml,
  retryHtml,
  screenTitleHtml,
} from '#source/client/access/access-markup';
import { setFamily } from '#source/client/family/family-store';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import {
  accessTexts,
  blockEmailText,
  endsInText,
  inviteEndsInText,
  onlineCountText,
  savedTermText,
  seenText,
  sessionEndsInText,
} from '#source/client/texts/access-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';
import { sampleFamily } from '#tests/support/sample-family';

const HOUR_IN_MILLISECONDS = 3_600_000;
const INVITE_HOURS = 30;
const SESSION_HOURS = 5;
const SHORT_HOURS = 2;
const NOW = Date.parse('2026-03-05T15:00:00.000Z');
const nobodyTaken: ReadonlySet<string> = new Set();
const administrator: AccessEmail = {
  addedAt: null,
  addedBy: null,
  branches: [],
  email: 'owner@example.test',
  expiresAt: null,
  hasCalendarLink: false,
  id: '0a0a0a0a0a0a',
  isOnline: false,
  lastSeenAt: null,
  personId: null,
  profile: AccessProfile.OWNER,
  sessionEndsAt: null,
};
const friend: AccessEmail = {
  ...administrator,
  addedAt: '2026-03-04T15:00:00.000Z',
  addedBy: 'owner@example.test',
  email: 'friend@example.test',
  id: '0b0b0b0b0b0b',
  personId: 'aunt',
  profile: AccessProfile.FAMILY,
};
const guest: AccessEmail = { ...friend, personId: null, profile: AccessProfile.GUEST };

beforeEach(() => {
  setFamily(sampleFamily);
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

function shownEntry(entry: AccessEmail, takenPersonIds: ReadonlySet<string>): string {
  return entryHtml(entry, takenPersonIds, startProfiles);
}

function instantIn(hourCount: number): string {
  return new Date(NOW + hourCount * HOUR_IN_MILLISECONDS).toISOString();
}

test('lets the body scroll while a panel behind it holds the page', () => {
  expect(accessDialogHtml()).toContain('data-element="access-body" data-scroll-area');
});

test('shows one row for each person, with the name, the e-mail, and the kind', () => {
  const html = emailListHtml([administrator, friend, guest]);
  expect(html).toContain(accessProfileTexts[AccessProfile.OWNER]);
  expect(html).toContain('Eva do Bosque');
  expect(html).toContain(friend.email);
  expect(html).toContain('data-profile="guest"');
  expect(html).toContain(`data-access-open="${friend.id}"`);
  expect(html).not.toContain('<select');
});

test('counts who is online and says when the others came', () => {
  const online = { ...friend, isOnline: true, lastSeenAt: instantIn(0) };
  const away = { ...friend, lastSeenAt: instantIn(-SESSION_HOURS) };
  const html = emailListHtml([online, away]);
  expect(html).toContain(onlineCountText(1));
  expect(html).toContain(accessTexts.online);
  expect(html).toContain(seenText(SESSION_HOURS * HOUR_IN_MILLISECONDS));
});

test('tells how long the invitation and the session last', () => {
  const html = emailListHtml([
    {
      ...guest,
      expiresAt: instantIn(INVITE_HOURS),
      lastSeenAt: instantIn(0),
      sessionEndsAt: instantIn(SHORT_HOURS),
    },
  ]);
  expect(html).toContain(inviteEndsInText(INVITE_HOURS * HOUR_IN_MILLISECONDS));
  expect(html).toContain(sessionEndsInText(SHORT_HOURS * HOUR_IN_MILLISECONDS));
  expect(html).toContain('1 dia e 6 h');
});

test('says whether the invitation was accepted or has ended', () => {
  const ended = { ...guest, expiresAt: instantIn(-1) };
  const seen = { ...ended, lastSeenAt: instantIn(-SHORT_HOURS) };
  expect(emailListHtml([guest])).toContain(accessTexts.pendingInvite);
  expect(emailListHtml([ended])).toContain(accessTexts.inviteEnded);
  expect(emailListHtml([ended])).not.toContain(accessTexts.pendingInvite);
  expect(emailListHtml([seen])).toContain(accessTexts.inviteEnded);
  expect(shownEntry(guest, nobodyTaken)).toContain(accessTexts.waiting);
  expect(shownEntry(seen, nobodyTaken)).toContain(accessTexts.accepted);
});

test('shows the visit and the session of a person', () => {
  const during = {
    ...friend,
    isOnline: true,
    lastSeenAt: instantIn(0),
    sessionEndsAt: instantIn(SESSION_HOURS),
  };
  const after = { ...friend, lastSeenAt: instantIn(-SESSION_HOURS) };
  expect(shownEntry(during, nobodyTaken)).toContain(
    endsInText(SESSION_HOURS * HOUR_IN_MILLISECONDS),
  );
  expect(shownEntry(during, nobodyTaken)).toContain(accessTexts.online);
  expect(shownEntry(after, nobodyTaken)).toContain(accessTexts.closedSession);
  expect(shownEntry(after, nobodyTaken)).toContain(seenText(SESSION_HOURS * HOUR_IN_MILLISECONDS));
});

test('asks for the person of the administrator only while nobody is linked', () => {
  const linked = { ...administrator, personId: 'father' };
  expect(shownEntry(administrator, nobodyTaken)).toContain('data-element="access-person"');
  expect(shownEntry(linked, nobodyTaken)).not.toContain('<select');
  expect(entryFootHtml(administrator)).toBe('');
  expect(entryFootHtml(friend)).toContain('data-access-remove');
});

test('offers the living people but the one of the administrator', () => {
  const html = shownEntry(friend, new Set(['father']));
  expect(html).toContain('<option selected value="aunt">Eva do Bosque</option>');
  expect(html).toContain(`<option value="">${accessTexts.nobody}</option>`);
  expect(html).not.toContain('value="father"');
  expect(html).not.toContain('Gil Lago');
  expect(addFormHtml(new Set(['father']))).not.toContain('value="father"');
  expect(addFormHtml(nobodyTaken)).toContain('value="father"');
});

test('keeps a linked person who has died and forgets one who left the tree', () => {
  const kept = shownEntry({ ...friend, personId: 'grandfather' }, nobodyTaken);
  const gone = shownEntry({ ...friend, personId: 'stranger' }, nobodyTaken);
  expect(kept).toContain('<option selected value="grandfather">');
  expect(gone).not.toContain('selected value="stranger"');
});

test('shows the term of a guest in the place of the person', () => {
  const open = shownEntry(guest, nobodyTaken);
  const ended = shownEntry({ ...guest, expiresAt: '2026-03-04T15:00:00.000Z' }, nobodyTaken);
  const running = shownEntry({ ...guest, expiresAt: '2999-03-04T15:00:00.000Z' }, nobodyTaken);
  expect(open).not.toContain('data-element="access-person"');
  expect(open).toContain(`<option selected value="kept">${accessTexts.openTerm}</option>`);
  expect(ended).toContain(savedTermText('04/03/2026', true));
  expect(running).toContain(savedTermText('04/03/2999', false));
});

test('says when an e-mail was added, and by whom when it is known', () => {
  const known = shownEntry(friend, nobodyTaken);
  const unknown = shownEntry({ ...friend, addedBy: null }, nobodyTaken);
  expect(known).toContain(`${accessTexts.addedAt} 04/03/2026 ${accessTexts.addedBy} owner@`);
  expect(unknown).toContain(`${accessTexts.addedAt} 04/03/2026</p>`);
  expect(shownEntry(administrator, nobodyTaken)).not.toContain(accessTexts.addedAt);
});

test('escapes what people typed', () => {
  const email = `"<img/src='x'>&"@example.test`;
  const entry = { ...guest, addedBy: email, email };
  const confirmation = confirmationHtml(accessTexts.block, blockEmailText(email));
  const html = [
    emailListHtml([entry]),
    shownEntry(entry, nobodyTaken),
    screenTitleHtml(email),
    confirmation,
  ].join('');
  expect(html).not.toContain('<img');
  expect(confirmation).toContain('&quot;&lt;img/src=&#39;x&#39;&gt;&amp;&quot;@example.test');
});

test('says that the list is empty, is loading, or can be loaded again', () => {
  expect(emailListHtml([])).toContain(accessTexts.emptyList);
  expect(loadingHtml()).toContain(accessTexts.loading);
  expect(retryHtml()).toContain(accessTexts.retry);
});
