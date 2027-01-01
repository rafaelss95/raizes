import { afterEach, assert, expect, test, vi } from 'vitest';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { calendarFamilyFile } from '#source/client/calendar/calendar-family-file';
import { birthdayEventText, deathMemoryText } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import { sceneFamily } from '#tests/support/scene-family';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  environmentFor,
  RELATIVE_EMAIL,
  sendJson,
} from '#tests/support/worker-calls';

const DEATH_YEAR = 1999;
const EMAIL_PATH = `/api/access-emails/${RELATIVE_EMAIL}`;
const LINK_PATH = '/api/calendar-link';
const TOKEN_LENGTH = 43;
const BIRTHDAY = birthdayEventText('Ana Clara Lago');
const MEMORY = deathMemoryText('Gil Lago Filho', DEATH_YEAR);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function environmentWith(store: MemoryStore, changes: Partial<Environment> = {}): Environment {
  const file = calendarFamilyFile(sceneFamily);
  return {
    ...environmentFor(store, ''),
    ASSETS: { fetch: () => Promise.resolve(new Response(file)) },
    ...changes,
  };
}

function read(
  store: MemoryStore,
  path: string,
  { method = 'GET', ...changes }: Reading = {},
): Promise<Response> {
  const request = new Request(`http://localhost${path}`, { method });
  return worker.fetch(request, environmentWith(store, changes));
}

async function linkOf(store: MemoryStore, email = RELATIVE_EMAIL): Promise<string> {
  const { body } = await sendJson(store, 'POST', LINK_PATH, { email });
  const path = valueAt(body, 'path');
  assert(typeof path === 'string');
  return path;
}

async function textOf(store: MemoryStore, path: string): Promise<string> {
  const response = await read(store, path);
  const text = await response.text();
  return text.replaceAll('\r\n ', '').replaceAll(String.raw`\,`, ',');
}

test('answers a calendar that never signs in, with the living only', async () => {
  vi.setSystemTime('2026-07-15T09:30:00Z');
  const store = memoryStore();
  const path = await linkOf(store);
  const response = await read(store, path);
  const text = await textOf(store, path);
  expect(response.headers.get('content-type')).toBe('text/calendar; charset=utf-8');
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(text).toContain(BIRTHDAY);
  expect(text).not.toContain(MEMORY);
  expect(text).not.toContain('2001');
});

test('adds who died to the same link', async () => {
  const store = memoryStore();
  const path = await linkOf(store);
  await sendJson(store, 'PATCH', LINK_PATH, { hasMemories: true });
  await expect(textOf(store, path)).resolves.toContain(MEMORY);
  await expect(linkOf(store)).resolves.toBe(path);
});

test('refuses a choice that is not one, or without a link', async () => {
  const store = memoryStore();
  const early = await sendJson(store, 'PATCH', LINK_PATH, { hasMemories: true });
  const odd = await sendJson(store, 'PATCH', LINK_PATH, { hasMemories: 'yes' });
  expect(early.response.status).toBe(HttpStatus.NOT_FOUND);
  expect(odd.response.status).toBe(HttpStatus.BAD_REQUEST);
});

test('gives each person a link of their own', async () => {
  const store = memoryStore();
  const own = await linkOf(store);
  const other = await linkOf(store, ADMINISTRATOR_EMAIL);
  expect(own).toMatch(/^\/calendar\.ics\?token=[\w-]{43}$/u);
  expect(other).not.toBe(own);
  expect([...store.entries.keys()].join(' ')).not.toContain(own.slice(own.indexOf('=') + 1));
});

test('tells nothing apart between a wrong, a canceled and a missing link', async () => {
  const store = memoryStore();
  const path = await linkOf(store);
  await sendJson(store, 'PATCH', EMAIL_PATH, {
    email: ADMINISTRATOR_EMAIL,
    hasCalendarLink: false,
  });
  const wrong = `/calendar.ics?token=${'A'.repeat(TOKEN_LENGTH)}`;
  const answers = await Promise.all(
    [path, wrong, '/calendar.ics', '/calendar.ics?token=acesso:relative@example.test'].map(
      async (address) => {
        const response = await read(store, address);
        return [response.status, await response.text(), [...response.headers].join(' ')];
      },
    ),
  );
  expect(new Set(answers.map((answerParts) => JSON.stringify(answerParts))).size).toBe(1);
  const [[status, text] = []] = answers;
  expect([status, text]).toStrictEqual([HttpStatus.NOT_FOUND, '']);
});

test('closes the link with the access, and does not bring it back', async () => {
  const store = memoryStore();
  const path = await linkOf(store);
  await callWorker(store, 'DELETE', EMAIL_PATH, { email: ADMINISTRATOR_EMAIL });
  const removed = await read(store, path);
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, { text: '{}' });
  const back = await read(store, path);
  expect([removed.status, back.status]).toStrictEqual([HttpStatus.NOT_FOUND, HttpStatus.NOT_FOUND]);
});

test('closes the link of someone who becomes a guest, and gives a guest none', async () => {
  const store = memoryStore();
  const path = await linkOf(store);
  const guest = JSON.stringify({ expiresAt: null, profile: AccessProfile.GUEST });
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, { text: guest });
  const closed = await read(store, path);
  const refused = await sendJson(store, 'POST', LINK_PATH, {});
  expect(closed.status).toBe(HttpStatus.NOT_FOUND);
  expect(refused.response.status).toBe(HttpStatus.FORBIDDEN);
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, { text: '{}' });
  await sendJson(store, 'PATCH', EMAIL_PATH, {
    dayCount: 1,
    email: ADMINISTRATOR_EMAIL,
    profile: AccessProfile.GUEST,
  });
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, { text: '{}' });
  const back = await read(store, path);
  expect(back.status).toBe(HttpStatus.NOT_FOUND);
});

test('opens only the calendar with the link, and only to read', async () => {
  const store = memoryStore();
  const path = await linkOf(store);
  const query = path.slice(path.indexOf('?'));
  const closed = {
    ACCESS_AUDIENCE: 'audience',
    ACCESS_TEAM_DOMAIN: 'https://team.test',
    AUTHENTICATION_MODE: 'access',
  };
  const open = await read(store, path, closed);
  const head = await read(store, path, { ...closed, method: 'HEAD' });
  const sent = await read(store, path, { ...closed, method: 'POST' });
  const page = await read(store, `/${query}`, closed);
  const api = await read(store, `/api/sugestoes${query}`, closed);
  const file = await read(store, `/calendar-family.json${query}`, closed);
  expect(open.status).toBe(HttpStatus.SUCCESS);
  expect(head.status).toBe(HttpStatus.SUCCESS);
  await expect(head.text()).resolves.toBe('');
  expect(sent.status).toBe(HttpStatus.NOT_FOUND);
  for (const { status } of [page, api, file]) {
    expect(status).toBe(HttpStatus.UNAUTHORIZED);
  }
});

test('stays closed while the site is not configured', async () => {
  const store = memoryStore();
  const path = await linkOf(store);
  const response = await read(store, path, { AUTHENTICATION_MODE: '' });
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

test('keeps the family file of the calendar from the family too', async () => {
  const { response } = await callWorker(memoryStore(), 'GET', '/calendar-family.json');
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

test('writes no link in the log when it fails, and asks the calendar to come back', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  const path = await linkOf(store);
  const response = await read(store, path, {
    ASSETS: { fetch: () => Promise.resolve(new Response('closed')) },
  });
  expect(response.status).toBe(HttpStatus.OUT_OF_SERVICE);
  await expect(response.text()).resolves.toBe('');
  expect(logged).toHaveBeenCalledOnce();
  expect(String(logged.mock.calls)).not.toContain(path.slice(path.indexOf('=') + 1));
});

test('tells the owner who has a link', async () => {
  const store = memoryStore();
  await linkOf(store);
  const { body, text } = await callWorker(store, 'GET', '/api/access-emails', {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(body).toMatchObject({
    emails: [
      { email: ADMINISTRATOR_EMAIL, hasCalendarLink: false },
      { email: RELATIVE_EMAIL, hasCalendarLink: true },
    ],
  });
  expect(text).not.toContain('token');
});

type Reading = Partial<Environment> & ReadingMethod;

type ReadingMethod = { method?: string };
