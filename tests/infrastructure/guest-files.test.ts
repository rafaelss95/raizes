import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { closedPermissions } from '#source/infrastructure/profile-permissions';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import { siteAssets } from '#tests/support/site-assets';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  RELATIVE_EMAIL,
} from '#tests/support/worker-calls';

const DAY_IN_MILLISECONDS = 86_400_000;
const DAYS_IN_WEEK = 7;
const EMAILS_PATH = '/api/access-emails';
const GUEST_EMAIL = 'guest@example.test';
const TODAY = new Date('2026-05-06T12:00:00.000Z');
const NEXT_WEEK = '2026-05-13T12:00:00.000Z';
const wrongAccesses = [
  '{"profile":"friend"}',
  '{"profile":"guest"}',
  '{"dayCount":0,"profile":"guest"}',
  '{"dayCount":-1,"profile":"guest"}',
  '{"dayCount":1.5,"profile":"guest"}',
  '{"dayCount":8,"profile":"guest"}',
  '{"dayCount":null,"profile":"guest"}',
  '{"dayCount":"7","profile":"guest"}',
] as const;

beforeEach(() => {
  vi.useFakeTimers({ now: TODAY, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

function guestStore(expiresAt: unknown = null): ReturnType<typeof memoryStore> {
  const store = memoryStore();
  const text = JSON.stringify({ expiresAt, profile: AccessProfile.GUEST });
  store.entries.set(`acesso:${GUEST_EMAIL}`, { text });
  return store;
}

async function guestFileStatus(path: string, accept = '*/*'): Promise<string> {
  const requested: string[] = [];
  const environment = {
    ...environmentFor(guestStore(), GUEST_EMAIL),
    ASSETS: {
      fetch: (request: Request): Promise<Response> => {
        const { pathname } = new URL(request.url);
        if (pathname === '/access-rules.json') {
          return siteAssets().fetch(request);
        }
        requested.push(pathname);
        return Promise.resolve(new Response('site file'));
      },
    },
  };
  const visit = new Request(new URL(path, 'http://localhost'), { headers: { accept } });
  const { status } = await worker.fetch(visit, environment);
  return `${String(status)} ${requested.join(' ')}`.trim();
}

test('adds a guest whose access ends by itself', async () => {
  const store = memoryStore();
  const body = JSON.stringify({
    dayCount: DAYS_IN_WEEK,
    email: GUEST_EMAIL,
    personId: 'aunt',
    profile: AccessProfile.GUEST,
  });
  const headers = { 'content-type': 'application/json' };
  const guest = await callWorker(store, 'POST', EMAILS_PATH, {
    body,
    email: ADMINISTRATOR_EMAIL,
    headers,
  });
  expect(guest.body).toStrictEqual({
    email: GUEST_EMAIL,
    expiresAt: NEXT_WEEK,
    id: expect.any(String) as unknown,
    ok: true,
    personId: null,
    profile: AccessProfile.GUEST,
  });
  const during = await callWorker(store, 'GET', '/', { email: GUEST_EMAIL });
  vi.setSystemTime(TODAY.getTime() + DAYS_IN_WEEK * DAY_IN_MILLISECONDS);
  const after = await callWorker(store, 'GET', '/', { email: GUEST_EMAIL });
  const api = await callWorker(store, 'GET', '/api/access', { email: GUEST_EMAIL });
  const list = await callWorker(store, 'GET', EMAILS_PATH, { email: ADMINISTRATOR_EMAIL });
  expect(during.response.status).toBe(HttpStatus.SUCCESS);
  expect(after.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(api.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(list.text).toContain(GUEST_EMAIL);
});

test.each(['yesterday', '', false, '2026-05-06T12:00:00.000Z'])(
  'keeps out a guest whose term is %s',
  async (expiresAt) => {
    const { response } = await callWorker(guestStore(expiresAt), 'GET', '/', {
      email: GUEST_EMAIL,
    });
    expect(response.status).toBe(HttpStatus.FORBIDDEN);
  },
);

test.each(['', 'guest', '{', 'null', '[]'])('keeps out an entry that says %s', async (text) => {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, { text });
  const { response } = await callWorker(store, 'GET', '/', { email: GUEST_EMAIL });
  expect(response.status).toBe(HttpStatus.FORBIDDEN);
});

test('opens the portraits to a guest', async () => {
  await expect(guestFileStatus('/documents/portrait-1.webp')).resolves.toBe(
    '200 /documents/portrait-1.webp',
  );
  await expect(guestFileStatus('/documents/portrait-x.webp')).resolves.toBe('404');
});

test('treats a kind that nobody knows as a guest', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, { text: '{"profile":"friend"}' });
  const { body } = await callWorker(store, 'GET', '/api/access', { email: GUEST_EMAIL });
  expect(body).toMatchObject({ profile: AccessProfile.GUEST });
});

test.each([
  ['GET', '/api/access-emails'],
  ['POST', '/api/access-emails'],
  ['PATCH', `/api/access-emails/${GUEST_EMAIL}`],
  ['DELETE', `/api/access-emails/${GUEST_EMAIL}`],
  ['GET', '/api/sugestoes'],
  ['POST', '/api/sugestoes'],
  ['PATCH', '/api/sugestoes/one'],
  ['DELETE', '/api/sugestoes/one'],
  ['POST', '/api/anexos'],
  ['GET', '/api/anexos/one'],
  ['GET', '/api/notifications'],
  ['POST', '/api/notifications/read'],
  ['POST', '/api/notifications/read-all'],
  ['GET', '/api/own-suggestions'],
  ['POST', '/api/own-suggestions/one'],
  ['GET', '/api/research-journal'],
  ['GET', '/api/research'],
  ['POST', '/api/research/one'],
  ['POST', '/api/access'],
  ['GET', '/api/email-news'],
  ['POST', '/api/email-news'],
  ['POST', '/api/email-news/test'],
  ['GET', '/api/tree-changes'],
  ['POST', '/api/tree-changes'],
  ['PATCH', '/api/tree-changes/one'],
  ['GET', '/api/tree-alerts'],
  ['GET', '/api/tree-history'],
  ['GET', '/api/anything'],
])('refuses %s %s to a guest', async (method, path) => {
  const store = guestStore();
  const { size } = store.entries;
  const { body, response } = await callWorker(store, method, path, { email: GUEST_EMAIL });
  expect(response.status).toBe(HttpStatus.FORBIDDEN);
  expect(body).toStrictEqual({ error: copy.access.guestRefused, ok: false });
  expect(store.entries.size).toBe(size);
});

test('tells a guest only the kind of their own access', async () => {
  const store = guestStore();
  store.entries.set(`acesso-pessoa:${GUEST_EMAIL}`, { text: 'aunt' });
  const { body } = await callWorker(store, 'GET', '/api/access', { email: GUEST_EMAIL });
  expect(body).toStrictEqual({
    hasSeenTour: false,
    ok: true,
    permissions: closedPermissions,
    personId: null,
    profile: AccessProfile.GUEST,
    sessionSeconds: 7200,
  });
});

test.each([
  ['/', '200 /guest/'],
  ['/?person=aunt', '200 /guest/'],
  ['/assets/page-A1_b.js', '200 /assets/page-A1_b.js'],
  ['/icons/icon-192.png', '200 /icons/icon-192.png'],
  ['/documents/doc-02.webp', '200 /documents/doc-02.webp'],
  ['/documents/doc-02-thumb.webp', '200 /documents/doc-02-thumb.webp'],
  ['/index.html', '404'],
  ['/index', '404'],
  ['/%69ndex.html', '404'],
  ['/.//index.html', '404'],
  ['/guest/../index.html', '404'],
  ['/assets/../index.html', '404'],
  ['/assets/%2e%2e/index.html', '404'],
  ['/assets/..%2findex.html', '404'],
  ['/documents/doc-90.webp', '404'],
  ['/documents/doc-90-thumb.webp', '404'],
  ['/documents/doc-13.webp', '404'],
  ['/documents/doc-13-thumb.webp', '404'],
  ['/documents/doc-999.webp', '404'],
  ['/documents/doc-02.webp/..%2fdoc-90.webp', '404'],
  ['/documents/', '404'],
  ['/_headers', '404'],
  ['/document-texts/guests.json', '404'],
])('gives a guest %s as %s', async (path, answer) => {
  await expect(guestFileStatus(path)).resolves.toBe(answer);
});

test('sends a guest who visits another page to the first one', async () => {
  await expect(guestFileStatus('/index.html', 'text/html')).resolves.toBe('302');
});

test('changes the access of an e-mail and forgets the person of a guest', async () => {
  const store = memoryStore();
  const change = async (email: string, access: string): Promise<number> => {
    const { response } = await callWorker(store, 'PATCH', `${EMAILS_PATH}/${email}`, {
      body: access,
      email: ADMINISTRATOR_EMAIL,
      headers: { 'content-type': 'application/json' },
    });
    return response.status;
  };
  await change(RELATIVE_EMAIL, '{"personId":"aunt"}');
  const guest = '{"dayCount":1,"profile":"guest"}';
  await expect(change(RELATIVE_EMAIL, guest)).resolves.toBe(HttpStatus.SUCCESS);
  expect(store.entries.has(`acesso-pessoa:${RELATIVE_EMAIL}`)).toBe(false);
  await expect(change(RELATIVE_EMAIL, '{"profile":"family"}')).resolves.toBe(HttpStatus.SUCCESS);
  await expect(change('nobody@example.test', guest)).resolves.toBe(HttpStatus.NOT_FOUND);
  await expect(change(ADMINISTRATOR_EMAIL, guest)).resolves.toBe(HttpStatus.BAD_REQUEST);
  const refused = await Promise.all(wrongAccesses.map((access) => change(RELATIVE_EMAIL, access)));
  expect(new Set(refused)).toStrictEqual(new Set([HttpStatus.BAD_REQUEST]));
});
