import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import worker from '#source/infrastructure/worker';
import { mailEnvironment } from '#tests/support/mail-environment';
import {
  letterRecipients,
  letterTexts,
  mailServer,
  restartMailServer,
} from '#tests/support/mail-server';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  RELATIVE_EMAIL,
  sendJson,
} from '#tests/support/worker-calls';

const EMAIL_NEWS_ADDRESS = 'http://localhost/api/email-news';
const TEST_LIMIT = 5;

beforeEach(() => {
  restartMailServer();
  vi.useFakeTimers({ now: new Date('2026-12-06T12:00:00.000Z'), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

function ask(environment: Environment, path = '', method = 'GET'): Promise<Response> {
  return worker.fetch(new Request(`${EMAIL_NEWS_ADDRESS}${path}`, { method }), environment);
}

test('says whether the summary is available, on, and open to a test', async () => {
  const store = memoryStore();
  const { body } = await callWorker(store, 'GET', '/api/email-news');
  expect(body).toStrictEqual({ canTest: false, isAvailable: false, isOn: true, ok: true });
  await sendJson(store, 'POST', '/api/email-news', { isOn: false });
  const relative = await ask(mailEnvironment(store, RELATIVE_EMAIL));
  const administrator = await ask(mailEnvironment(store, ADMINISTRATOR_EMAIL));
  await expect(relative.json()).resolves.toMatchObject({ canTest: false, isOn: false });
  await expect(administrator.json()).resolves.toMatchObject({ canTest: true, isOn: true });
});

test('sends a test only to the administrator who asked, and remembers nothing', async () => {
  const store = memoryStore();
  const answer = await ask(mailEnvironment(store, ADMINISTRATOR_EMAIL), '/test', 'POST');
  await ask(mailEnvironment(store, ADMINISTRATOR_EMAIL, []), '/test', 'POST');
  expect(answer.status).toBe(HttpStatus.SUCCESS);
  expect(letterRecipients()).toStrictEqual([ADMINISTRATOR_EMAIL, ADMINISTRATOR_EMAIL]);
  const [first, second] = letterTexts();
  expect(first).toContain(copy.emailNews.test);
  expect(first).toContain(copy.weekSummary.greeting);
  expect(second).not.toContain(copy.weekSummary.greeting);
  expect([...store.entries.keys()].join(' ')).not.toContain('email-news-told');
});

test('refuses a test to a relative, without the settings, and after too many', async () => {
  const store = memoryStore();
  const relative = await ask(mailEnvironment(store, RELATIVE_EMAIL), '/test', 'POST');
  const withoutSettings = await callWorker(store, 'POST', '/api/email-news/test', {
    email: ADMINISTRATOR_EMAIL,
  });
  const environment = mailEnvironment(store, ADMINISTRATOR_EMAIL);
  for (let count = 0; count < TEST_LIMIT; count += 1) {
    await ask(environment, '/test', 'POST');
  }
  const last = await ask(environment, '/test', 'POST');
  expect(relative.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(withoutSettings.body).toStrictEqual({ error: copy.emailNews.setupMissing, ok: false });
  expect(last.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
  expect(mailServer.letters).toHaveLength(TEST_LIMIT);
});

test('says when the mail server refuses the test', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  mailServer.failure = 'AUTH';
  const answer = await ask(mailEnvironment(memoryStore(), ADMINISTRATOR_EMAIL), '/test', 'POST');
  expect(answer.status).toBe(HttpStatus.OUT_OF_SERVICE);
  await expect(answer.json()).resolves.toStrictEqual({
    error: copy.emailNews.sendFailure,
    ok: false,
  });
  expect(log).toHaveBeenCalledOnce();
  log.mockRestore();
});

test('refuses a choice that is not one, and an unknown path', async () => {
  const store = memoryStore();
  const choice = await sendJson(store, 'POST', '/api/email-news', { isOn: 'yes' });
  const unknown = await callWorker(store, 'DELETE', '/api/email-news');
  expect(choice.response.status).toBe(HttpStatus.BAD_REQUEST);
  expect(unknown.response.status).toBe(HttpStatus.NOT_FOUND);
});
