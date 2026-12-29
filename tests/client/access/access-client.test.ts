import { afterEach, expect, test, vi } from 'vitest';
import {
  allowEmail,
  blockEmail,
  canManageAccess,
  loadAccessEmails,
} from '#source/client/access/access-client';
import { accessTexts } from '#source/client/texts/access-texts';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, callWorker, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FRIEND_EMAIL = 'friend+tree@example.test';

function serveWorker(email: string): void {
  const store = memoryStore();
  vi.stubGlobal('fetch', async (path: string, options: RequestInit): Promise<Response> => {
    const { response, text } = await callWorker(store, options.method ?? 'GET', path, {
      email,
      headers: Object.fromEntries(new Headers(options.headers)),
      ...(typeof options.body === 'string' && { body: options.body }),
    });
    return new Response(text, { status: response.status });
  });
}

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
  const added = await allowEmail(` ${FRIEND_EMAIL.toUpperCase()} `);
  const during = await loadAccessEmails();
  const removalFailure = await blockEmail(FRIEND_EMAIL);
  const after = await loadAccessEmails();
  expect(added).toStrictEqual({ email: FRIEND_EMAIL, failure: null });
  expect(during.failure).toBeNull();
  expect(during.emails).toMatchObject([
    { addedAt: null, addedBy: null, email: ADMINISTRATOR_EMAIL, isAdministrator: true },
    { addedBy: ADMINISTRATOR_EMAIL, email: FRIEND_EMAIL, isAdministrator: false },
    { addedAt: null, addedBy: null, email: RELATIVE_EMAIL, isAdministrator: false },
  ]);
  expect(removalFailure).toBeNull();
  expect(after.emails.map(({ email }) => email)).toStrictEqual([
    ADMINISTRATOR_EMAIL,
    RELATIVE_EMAIL,
  ]);
});

test('tells the reason of the server for a refusal', async () => {
  serveWorker(ADMINISTRATOR_EMAIL);
  const repeated = await allowEmail(RELATIVE_EMAIL);
  const invalid = await allowEmail('nobody');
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

test('asks for a new sign-in when the session has ended', async () => {
  serveAnswer(() => Object.defineProperty(Response.error(), 'type', { value: 'opaqueredirect' }));
  await expect(loadAccessEmails()).resolves.toStrictEqual({
    emails: [],
    failure: accessTexts.sessionEnded,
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
    emails: [{ addedAt: null, addedBy: null, email: FRIEND_EMAIL, isAdministrator: false }],
    failure: null,
  });
});
