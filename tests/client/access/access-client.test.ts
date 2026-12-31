import { afterEach, expect, test, vi } from 'vitest';
import {
  allowEmail,
  blockEmail,
  canManageAccess,
  changeAccess,
  linkPerson,
  loadAccessEmails,
  loadVisitor,
} from '#source/client/access/access-client';
import { accessTexts } from '#source/client/texts/access-texts';
import { apiTexts } from '#source/client/texts/api-texts';
import { copy } from '#source/copy';
import { AccessKind } from '#source/infrastructure/access-kind';
import { HttpStatus } from '#source/infrastructure/http-status';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FRIEND_EMAIL = 'friend+tree@example.test';
const nobody = { isAnswered: true, isNew: true, linkedPersonId: null, sessionSeconds: null };
const family = { dayCount: null, kind: AccessKind.FAMILY, personId: null };

function serveAnswer(answer: () => Response): void {
  vi.stubGlobal('fetch', async (): Promise<Response> => {
    await Promise.resolve();
    return answer();
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test('adds an e-mail to the list and removes it', async () => {
  serveWorker(ADMINISTRATOR_EMAIL);
  const added = await allowEmail(` ${FRIEND_EMAIL.toUpperCase()} `, {
    ...family,
    personId: 'aunt',
  });
  const during = await loadAccessEmails();
  const removalFailure = await blockEmail(FRIEND_EMAIL);
  const after = await loadAccessEmails();
  expect(added).toMatchObject({
    entry: { email: FRIEND_EMAIL, expiresAt: null, kind: AccessKind.FAMILY, personId: 'aunt' },
    failure: null,
  });
  expect(during.failure).toBeNull();
  expect(during.emails).toMatchObject([
    { addedAt: null, addedBy: null, email: ADMINISTRATOR_EMAIL, isAdministrator: true },
    { addedBy: ADMINISTRATOR_EMAIL, email: FRIEND_EMAIL, isAdministrator: false, personId: 'aunt' },
    { addedAt: null, addedBy: null, email: RELATIVE_EMAIL, isAdministrator: false },
  ]);
  expect(removalFailure).toBeNull();
  expect(after.emails.map(({ email }) => email)).toStrictEqual([
    ADMINISTRATOR_EMAIL,
    RELATIVE_EMAIL,
  ]);
});

test('turns an e-mail into a guest with a term, and back into family', async () => {
  serveWorker(ADMINISTRATOR_EMAIL);
  const guest = await changeAccess(RELATIVE_EMAIL, { dayCount: 7, kind: AccessKind.GUEST });
  const during = await loadAccessEmails();
  const relative = await changeAccess(RELATIVE_EMAIL, { dayCount: null, kind: AccessKind.FAMILY });
  expect(guest.failure).toBeNull();
  expect(during.emails.at(-1)).toMatchObject({
    expiresAt: guest.expiresAt,
    kind: AccessKind.GUEST,
  });
  expect(relative).toStrictEqual({ expiresAt: null, failure: null });
});

test('tells the reason of the server for a refusal', async () => {
  serveWorker(ADMINISTRATOR_EMAIL);
  const repeated = await allowEmail(RELATIVE_EMAIL, family);
  const invalid = await allowEmail('nobody', family);
  expect(repeated.failure).toBe(copy.access.alreadyAllowed);
  expect(invalid.failure).toBe(copy.access.invalidEmail);
  await expect(blockEmail(ADMINISTRATOR_EMAIL)).resolves.toBe(copy.access.administratorStays);
});

test.each([
  { canManage: true, email: ADMINISTRATOR_EMAIL },
  { canManage: false, email: RELATIVE_EMAIL },
])('says whether $email manages the access', async ({ canManage, email }) => {
  serveWorker(email);
  await expect(canManageAccess()).resolves.toBe(canManage);
});

test('tells the visitor the person linked to their own e-mail', async () => {
  serveWorker(ADMINISTRATOR_EMAIL);
  await expect(loadVisitor()).resolves.toStrictEqual(nobody);
  await expect(linkPerson(RELATIVE_EMAIL, 'aunt')).resolves.toBeNull();
  await expect(loadVisitor()).resolves.toStrictEqual(nobody);
  await expect(linkPerson(ADMINISTRATOR_EMAIL, 'father')).resolves.toBeNull();
  await expect(loadVisitor()).resolves.toStrictEqual({ ...nobody, linkedPersonId: 'father' });
  await linkPerson(ADMINISTRATOR_EMAIL, null);
  await expect(loadVisitor()).resolves.toStrictEqual(nobody);
});

test.each([
  { status: HttpStatus.UNAUTHORIZED, visitor: 'signed out' },
  { status: HttpStatus.FORBIDDEN, visitor: 'no longer in the list' },
])('leaves no time to a visitor who is $visitor', async ({ status }) => {
  serveAnswer(() => Response.json({}, { status }));
  await expect(loadVisitor()).resolves.toStrictEqual({
    ...nobody,
    isNew: false,
    sessionSeconds: 0,
  });
});

test('opens the page without a link when the answer does not come', async () => {
  serveAnswer(() => {
    throw new TypeError('The network is down.');
  });
  await expect(loadVisitor()).resolves.toStrictEqual({
    ...nobody,
    isAnswered: false,
    isNew: false,
  });
});

test('asks for a new sign-in when the session has ended', async () => {
  serveAnswer(() => Object.defineProperty(Response.error(), 'type', { value: 'opaqueredirect' }));
  await expect(loadAccessEmails()).resolves.toStrictEqual({
    emails: [],
    failure: apiTexts.sessionEnded,
  });
  await expect(canManageAccess()).resolves.toBe(false);
});

test.each([
  { answer: (): Response => new Response('<html>'), name: 'a page' },
  { answer: (): Response => new Response('{}'), name: 'an answer without a list' },
  {
    answer: (): Response => new Response('', { status: HttpStatus.FAILURE }),
    name: 'a failure without a reason',
  },
  {
    answer: (): Response => {
      throw new TypeError('The network is down.');
    },
    name: 'no connection',
  },
])('tells that the list did not load after $name', async ({ answer }) => {
  serveAnswer(answer);
  await expect(loadAccessEmails()).resolves.toStrictEqual({
    emails: [],
    failure: accessTexts.failure,
  });
});

test('skips an entry without an e-mail', async () => {
  serveAnswer(() => Response.json({ emails: [null, { email: '' }, { email: FRIEND_EMAIL }] }));
  await expect(loadAccessEmails()).resolves.toStrictEqual({
    emails: [
      {
        addedAt: null,
        addedBy: null,
        email: FRIEND_EMAIL,
        expiresAt: null,
        hasCalendarLink: false,
        id: '',
        isAdministrator: false,
        isOnline: false,
        isOwner: false,
        kind: AccessKind.FAMILY,
        lastSeenAt: null,
        personId: null,
        sessionEndsAt: null,
      },
    ],
    failure: null,
  });
});
