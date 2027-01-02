import { expect, test } from 'vitest';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { ownerPermissions, startProfiles } from '#source/infrastructure/profile-permissions';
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
  expect(manager.body).toStrictEqual({
    branches: [],
    hasSeenTour: false,
    isSoleAdministrator: true,
    ok: true,
    permissions: ownerPermissions,
    personId: null,
    profile: AccessProfile.OWNER,
  });
  expect(relative.body).toStrictEqual({
    branches: [],
    hasSeenTour: false,
    isSoleAdministrator: false,
    ok: true,
    permissions: startProfiles.family,
    personId: null,
    profile: AccessProfile.FAMILY,
  });
});

test('adds an e-mail, which can enter until it is removed', async () => {
  const store = memoryStore();
  const body = JSON.stringify({
    email: ` ${NEW_EMAIL.toUpperCase()} `,
    profile: AccessProfile.FAMILY,
  });
  const before = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  const added = await callWorker(store, 'POST', EMAILS_PATH, { ...administrator, body, headers });
  const during = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  const list = await callWorker(store, 'GET', EMAILS_PATH, administrator);
  const path = `${EMAILS_PATH}/${encodeURIComponent(NEW_EMAIL)}`;
  const removed = await callWorker(store, 'DELETE', path, administrator);
  const after = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  expect(added.body).toStrictEqual({
    email: NEW_EMAIL,
    expiresAt: null,
    id: expect.stringMatching(/^[\da-f]{12}$/v) as unknown,
    ok: true,
    personId: null,
    profile: AccessProfile.FAMILY,
  });
  expect(list.body).toMatchObject({
    emails: [
      { email: ADMINISTRATOR_EMAIL, profile: AccessProfile.OWNER },
      { addedBy: ADMINISTRATOR_EMAIL, email: NEW_EMAIL, profile: AccessProfile.FAMILY },
      { email: RELATIVE_EMAIL, profile: AccessProfile.FAMILY },
    ],
  });
  expect(removed.response.status).toBe(HttpStatus.SUCCESS);
  expect([before, during, after].map(({ response }) => response.status)).toStrictEqual([
    HttpStatus.FORBIDDEN,
    HttpStatus.SUCCESS,
    HttpStatus.FORBIDDEN,
  ]);
});

test('tells each person only their own link', async () => {
  const store = memoryStore();
  const link = async (email: string, personId: string | null): Promise<number> => {
    const { response } = await callWorker(store, 'PATCH', `${EMAILS_PATH}/${email}`, {
      ...administrator,
      body: JSON.stringify({ personId }),
      headers,
    });
    return response.status;
  };
  await expect(link(RELATIVE_EMAIL, 'aunt')).resolves.toBe(HttpStatus.SUCCESS);
  await expect(link(ADMINISTRATOR_EMAIL, 'father')).resolves.toBe(HttpStatus.SUCCESS);
  const relative = await callWorker(store, 'GET', ACCESS_PATH);
  const list = await callWorker(store, 'GET', EMAILS_PATH, administrator);
  expect(relative.body).toStrictEqual({
    branches: [],
    hasSeenTour: false,
    isSoleAdministrator: false,
    ok: true,
    permissions: startProfiles.family,
    personId: 'aunt',
    profile: AccessProfile.FAMILY,
  });
  expect(list.body).toMatchObject({
    emails: [
      { email: ADMINISTRATOR_EMAIL, personId: 'father' },
      { email: RELATIVE_EMAIL, personId: 'aunt' },
    ],
  });
  await link(RELATIVE_EMAIL, null);
  const unlinked = await callWorker(store, 'GET', ACCESS_PATH);
  expect(unlinked.body).toMatchObject({ personId: null });
});

test('forgets the link with the access, and a link alone lets nobody in', async () => {
  const store = memoryStore();
  const options = { ...administrator, headers };
  const path = `${EMAILS_PATH}/${NEW_EMAIL}`;
  await callWorker(store, 'PATCH', path, { ...options, body: '{"personId":"aunt"}' });
  const page = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  await callWorker(store, 'DELETE', path, administrator);
  expect(page.response.status).toBe(HttpStatus.FORBIDDEN);
  expect([...store.entries.keys()].some((key) => key.includes(NEW_EMAIL))).toBe(false);
});

test('refuses a link from someone who does not manage the access', async () => {
  const store = memoryStore();
  const { response } = await callWorker(store, 'PATCH', `${EMAILS_PATH}/${RELATIVE_EMAIL}`, {
    body: '{"personId":"aunt"}',
    headers,
  });
  expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(store.entries.size).toBe(1);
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
  await expect(send(`cousin:${RELATIVE_EMAIL}`)).resolves.toStrictEqual(invalid);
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

test('lets an administrator add a guest, and nothing else', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, {
    text: JSON.stringify({ profile: AccessProfile.ADMINISTRATOR }),
  });
  const ask = async (method: string, path: string, sent: unknown): Promise<number> => {
    const options = { body: JSON.stringify(sent), headers };
    const { response } = await callWorker(store, method, path, options);
    return response.status;
  };
  const path = `${EMAILS_PATH}/${NEW_EMAIL}`;
  const guest = { dayCount: 1, email: NEW_EMAIL, profile: AccessProfile.GUEST };
  const family = { email: NEW_EMAIL, personId: 'aunt', profile: AccessProfile.FAMILY };
  const manager = { ...family, profile: AccessProfile.ADMINISTRATOR };
  await expect(ask('POST', EMAILS_PATH, family)).resolves.toBe(HttpStatus.FORBIDDEN);
  await expect(ask('POST', EMAILS_PATH, manager)).resolves.toBe(HttpStatus.FORBIDDEN);
  expect([...store.entries.keys()].some((key) => key.includes(NEW_EMAIL))).toBe(false);
  await expect(ask('POST', EMAILS_PATH, { ...guest, personId: 'aunt' })).resolves.toBe(
    HttpStatus.SUCCESS,
  );
  const reading = await callWorker(store, 'GET', EMAILS_PATH);
  const removal = await callWorker(store, 'DELETE', path);
  const refused = [
    reading.response.status,
    removal.response.status,
    await ask('PATCH', path, { dayCount: 7, profile: AccessProfile.GUEST }),
    await ask('PATCH', path, { profile: AccessProfile.FAMILY }),
    await ask('PATCH', path, { personId: 'aunt' }),
    await ask('PUT', '/api/access-profiles/administrator', startProfiles.administrator),
  ];
  expect(new Set(refused)).toStrictEqual(new Set([HttpStatus.UNAUTHORIZED]));
  const list = await callWorker(store, 'GET', EMAILS_PATH, administrator);
  expect(list.body).toMatchObject({
    emails: [
      { email: ADMINISTRATOR_EMAIL },
      { addedBy: RELATIVE_EMAIL, email: NEW_EMAIL, personId: null, profile: AccessProfile.GUEST },
      { email: RELATIVE_EMAIL },
    ],
    log: [{ action: 'added', by: RELATIVE_EMAIL, email: NEW_EMAIL, value: AccessProfile.GUEST }],
  });
});

test('adds again only an e-mail whose invitation ended', async () => {
  const store = memoryStore();
  const body = JSON.stringify({ dayCount: 1, email: NEW_EMAIL, profile: AccessProfile.GUEST });
  const add = async (): Promise<number> => {
    const options = { ...administrator, body, headers };
    const { response } = await callWorker(store, 'POST', EMAILS_PATH, options);
    return response.status;
  };
  store.entries.set(`acesso:${NEW_EMAIL}`, {
    text: JSON.stringify({ expiresAt: '2020-01-01T00:00:00.000Z', profile: AccessProfile.GUEST }),
  });
  await expect(add()).resolves.toBe(HttpStatus.SUCCESS);
  await expect(add()).resolves.toBe(HttpStatus.BAD_REQUEST);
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

test.each(['{', '{}', '{"personId":7}', '{"personId":""}', '{"personId":" "}', 'null'])(
  'keeps the link when it receives %s',
  async (body) => {
    const store = memoryStore();
    const path = `${EMAILS_PATH}/${RELATIVE_EMAIL}`;
    await callWorker(store, 'PATCH', path, {
      ...administrator,
      body: '{"personId":"aunt"}',
      headers: { 'content-type': 'Application/JSON' },
    });
    const wrong = await callWorker(store, 'PATCH', path, { ...administrator, body, headers });
    const relative = await callWorker(store, 'GET', ACCESS_PATH);
    expect(wrong.response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(relative.body).toMatchObject({ personId: 'aunt' });
  },
);

test('shows as ended an access with a term that cannot be read', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${NEW_EMAIL}`, {
    text: JSON.stringify({ expiresAt: 'someday', profile: AccessProfile.GUEST }),
  });
  const visit = await callWorker(store, 'GET', '/', { email: NEW_EMAIL });
  const list = await callWorker(store, 'GET', EMAILS_PATH, administrator);
  expect(visit.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(list.body).toMatchObject({
    emails: [{}, { email: NEW_EMAIL, expiresAt: '1970-01-01T00:00:00.000Z' }, {}],
  });
});

test('keeps the person of the administrator away from the other e-mails', async () => {
  const store = memoryStore();
  const options = { ...administrator, headers };
  const body = '{"personId":"father"}';
  await callWorker(store, 'PATCH', `${EMAILS_PATH}/${ADMINISTRATOR_EMAIL}`, { ...options, body });
  const linked = await callWorker(store, 'PATCH', `${EMAILS_PATH}/${RELATIVE_EMAIL}`, {
    ...options,
    body,
  });
  const added = await callWorker(store, 'POST', EMAILS_PATH, {
    ...options,
    body: JSON.stringify({ email: NEW_EMAIL, personId: 'father', profile: AccessProfile.FAMILY }),
  });
  const refusal = { error: copy.access.administratorPerson, ok: false };
  expect(linked.body).toStrictEqual(refusal);
  expect(added.body).toStrictEqual(refusal);
  expect([...store.entries.keys()].some((key) => key.includes(NEW_EMAIL))).toBe(false);
});
