import { expect, test } from 'vitest';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, callWorker, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const ACCESS_PATH = '/api/access';
const EMAILS_PATH = '/api/access-emails';
const NEW_EMAIL = 'cousin@example.test';
const administrator = { email: ADMINISTRATOR_EMAIL };
const headers = { 'content-type': 'application/json' };

test('tells only an administrator that the access can be managed', async () => {
  const store = memoryStore();
  const manager = await callWorker(store, 'GET', ACCESS_PATH, administrator);
  const relative = await callWorker(store, 'GET', ACCESS_PATH);
  expect(manager.body).toStrictEqual({ canManageAccess: true, ok: true });
  expect(relative.body).toStrictEqual({ canManageAccess: false, ok: true });
});

test('adds an e-mail, which can enter until it is removed', async () => {
  const store = memoryStore();
  const body = JSON.stringify({ email: ` ${NEW_EMAIL.toUpperCase()} ` });
  const before = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  const added = await callWorker(store, 'POST', EMAILS_PATH, { ...administrator, body, headers });
  const during = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  const list = await callWorker(store, 'GET', EMAILS_PATH, administrator);
  const path = `${EMAILS_PATH}/${encodeURIComponent(NEW_EMAIL)}`;
  const removed = await callWorker(store, 'DELETE', path, administrator);
  const after = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  expect(added.body).toStrictEqual({ email: NEW_EMAIL, ok: true });
  expect(list.body).toMatchObject({
    emails: [
      { email: ADMINISTRATOR_EMAIL, isAdministrator: true },
      { addedBy: ADMINISTRATOR_EMAIL, email: NEW_EMAIL, isAdministrator: false },
      { email: RELATIVE_EMAIL, isAdministrator: false },
    ],
  });
  expect(removed.response.status).toBe(HttpStatus.SUCCESS);
  expect([before, during, after].map(({ response }) => response.status)).toStrictEqual([
    HttpStatus.FORBIDDEN,
    HttpStatus.SUCCESS,
    HttpStatus.FORBIDDEN,
  ]);
});

test('keeps the administrator in with an empty list', async () => {
  const store = memoryStore();
  store.entries.clear();
  const page = await callWorker(store, 'GET', '/', administrator);
  const path = `${EMAILS_PATH}/${ADMINISTRATOR_EMAIL}`;
  const removal = await callWorker(store, 'DELETE', path, administrator);
  expect(page.response.status).toBe(HttpStatus.SUCCESS);
  expect(removal.body).toStrictEqual({ error: copy.access.administratorStays, ok: false });
});

test('refuses an e-mail that is wrong, repeated, or sent by a form', async () => {
  const store = memoryStore();
  const send = async (email: unknown, type = 'application/json'): Promise<unknown> => {
    const { body } = await callWorker(store, 'POST', EMAILS_PATH, {
      ...administrator,
      body: JSON.stringify({ email }),
      headers: { 'content-type': type },
    });
    return body;
  };
  const invalid = { error: copy.access.invalidEmail, ok: false };
  await expect(send('nobody')).resolves.toStrictEqual(invalid);
  await expect(send(null)).resolves.toStrictEqual(invalid);
  await expect(send(RELATIVE_EMAIL)).resolves.toMatchObject({ error: copy.access.alreadyAllowed });
  await expect(send(NEW_EMAIL, 'text/plain')).resolves.toMatchObject({
    error: copy.text.invalidSubmission,
  });
  const removal = await callWorker(store, 'DELETE', `${EMAILS_PATH}/%`, administrator);
  const wrongMethod = await callWorker(store, 'PATCH', EMAILS_PATH, administrator);
  expect(removal.response.status).toBe(HttpStatus.NOT_FOUND);
  expect(wrongMethod.response.status).toBe(HttpStatus.NOT_FOUND);
});

test('hides the list from everyone else', async () => {
  const store = memoryStore();
  const list = await callWorker(store, 'GET', EMAILS_PATH);
  const added = await callWorker(store, 'POST', EMAILS_PATH, {
    body: JSON.stringify({ email: NEW_EMAIL }),
    headers,
  });
  expect(list.text).not.toContain(RELATIVE_EMAIL);
  expect(list.response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(added.response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect([...store.entries.keys()].some((key) => key.includes(NEW_EMAIL))).toBe(false);
});
