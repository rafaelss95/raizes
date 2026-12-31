import { expect, test, vi } from 'vitest';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import {
  callWorker,
  environmentFor,
  RELATIVE_EMAIL,
  SITE_FILE_TEXT,
} from '#tests/support/worker-calls';

const PAGE_ADDRESS = 'http://localhost/';
const API_ADDRESS = 'http://localhost/api/sugestoes';
const STRANGER_EMAIL = 'stranger@example.test';

test('serves the site to a person of the list', async () => {
  const { response, text } = await callWorker(memoryStore(), 'GET', '/');
  expect(response.status).toBe(HttpStatus.SUCCESS);
  expect(text).toBe(SITE_FILE_TEXT);
});

test('keeps every file of the site from a person outside the list', async () => {
  for (const path of ['/', '/index.html', '/documents/doc-01.webp', '/robots.txt', '//', '/API/']) {
    const { response, text } = await callWorker(memoryStore(), 'GET', path, {
      email: STRANGER_EMAIL,
    });
    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(text).toContain(copy.access.refused);
    expect(text).not.toContain(SITE_FILE_TEXT);
  }
});

test('sends the visit of a page that does not exist to the first page', async () => {
  const lost: Environment = {
    ...environmentFor(memoryStore(), RELATIVE_EMAIL),
    ASSETS: { fetch: () => Promise.resolve(new Response(null, { status: HttpStatus.NOT_FOUND })) },
  };
  const visit = (path: string, accept: string): Promise<Response> =>
    worker.fetch(new Request(new URL(path, PAGE_ADDRESS), { headers: { accept } }), lost);
  const page = await visit('/family/album?view=fan', 'text/html,*/*;q=0.8');
  const home = await visit('/', 'text/html');
  const picture = await visit('/documents/doc-99.webp', 'image/webp,*/*;q=0.8');
  const api = await visit('/api/nothing', 'text/html');
  expect(page.status).toBe(HttpStatus.REDIRECT);
  expect(page.headers.get('location')).toBe('/');
  expect(home.status).toBe(HttpStatus.NOT_FOUND);
  expect(picture.status).toBe(HttpStatus.NOT_FOUND);
  expect(api.status).toBe(HttpStatus.UNAUTHORIZED);
});

test('refuses the API to a person outside the list', async () => {
  const { body, response } = await callWorker(memoryStore(), 'POST', '/api/sugestoes', {
    body: '{}',
    email: STRANGER_EMAIL,
  });
  expect(response.status).toBe(HttpStatus.FORBIDDEN);
  expect(body).toStrictEqual({ error: copy.access.refusedTitle, ok: false });
});

test('stays closed while the access settings are missing or incomplete', async () => {
  const { ASSETS, SUGESTOES } = environmentFor(memoryStore(), RELATIVE_EMAIL);
  const environments: Environment[] = [
    { ASSETS, SUGESTOES },
    { ACCESS_AUDIENCE: 'audience', ASSETS, SUGESTOES },
    { ACCESS_TEAM_DOMAIN: 'https://team.test', ASSETS, SUGESTOES },
  ];
  for (const environment of environments) {
    const response = await worker.fetch(new Request(PAGE_ADDRESS), environment);
    expect(response.status).toBe(HttpStatus.OUT_OF_SERVICE);
    await expect(response.text()).resolves.toContain(copy.access.preparation);
  }
});

test('asks a visitor without a valid token to sign in', async () => {
  const environment = {
    ...environmentFor(memoryStore(), RELATIVE_EMAIL),
    ACCESS_AUDIENCE: 'audience',
    ACCESS_TEAM_DOMAIN: 'https://team.test',
    AUTHENTICATION_MODE: 'access',
  };
  const requests = [
    new Request(PAGE_ADDRESS),
    new Request(PAGE_ADDRESS, { headers: { 'cf-access-jwt-assertion': 'a.b.c' } }),
    new Request(PAGE_ADDRESS, {
      headers: { 'cf-access-authenticated-user-email': RELATIVE_EMAIL },
    }),
  ];
  for (const request of requests) {
    const response = await worker.fetch(request, environment);
    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    await expect(response.text()).resolves.toContain(copy.access.signIn);
  }
});

test('ignores the development sign-in away from this machine', async () => {
  const response = await worker.fetch(
    new Request('https://site.test/'),
    environmentFor(memoryStore(), RELATIVE_EMAIL),
  );
  expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
});

test('answers a refusal with its status and its text', async () => {
  const { body, response } = await callWorker(memoryStore(), 'GET', '/api/sugestoes');
  expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(body).toStrictEqual({ error: copy.text.unauthorized, ok: false });
  expect(response.headers.get('cache-control')).toBe('no-store');
});

test('empties the copy of the page in a device that lost its access', async () => {
  const { response } = await callWorker(memoryStore(), 'GET', '/', { email: STRANGER_EMAIL });
  expect(response.headers.get('clear-site-data')).toBe('"cache"');
});

test('logs a failure of the store and answers without its details', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  const failure = new RangeError('The store is away.');
  store.get = async (): Promise<string | null> => {
    await Promise.resolve();
    throw failure;
  };
  const environment = environmentFor(store, RELATIVE_EMAIL);
  const answer = await worker.fetch(new Request(API_ADDRESS), environment);
  const page = await worker.fetch(new Request(PAGE_ADDRESS), environment);
  expect(answer.status).toBe(HttpStatus.FAILURE);
  expect(page.status).toBe(HttpStatus.OUT_OF_SERVICE);
  await expect(answer.json()).resolves.toStrictEqual({ error: copy.text.failure, ok: false });
  expect(log).toHaveBeenCalledWith(failure);
  log.mockRestore();
});
