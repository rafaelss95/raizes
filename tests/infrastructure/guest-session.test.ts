import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { sessionEndedText } from '#source/client/texts/session-texts';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';
import worker from '#source/infrastructure/worker';
import { signingKeys, signToken } from '#tests/support/access-tokens';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, environmentFor, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const AUDIENCE = 'guest-session-audience';
const DAY_IN_SECONDS = 86_400;
const GUEST_EMAIL = 'guest@example.test';
const MINUTE_IN_SECONDS = 60;
const OPEN_LETTER_RULES = JSON.stringify({
  documents: [{ files: ['doc-02'], id: 'letter', isOpenToGuests: true, isReserved: false }],
});
const SECOND_IN_MILLISECONDS = 1000;
const SESSION_IN_MINUTES = GUEST_SESSION_IN_HOURS * MINUTE_IN_SECONDS;
const LATER_IN_MINUTES = SESSION_IN_MINUTES + SESSION_IN_MINUTES;
const SITE = 'https://site.test';
const TEAM_DOMAIN = 'https://guest-session.test';
const keys = await signingKeys();

beforeEach(() => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ keys: [keys.publicKey] })));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function visit(email: string, path: string, minutesAgo: number | null): Promise<Response> {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, {
    text: JSON.stringify({ expiresAt: null, profile: AccessProfile.GUEST }),
  });
  const now = Math.floor(Date.now() / SECOND_IN_MILLISECONDS);
  const token = await signToken(
    keys,
    { alg: 'RS256', kid: 'test-key' },
    {
      aud: [AUDIENCE],
      email,
      exp: now + DAY_IN_SECONDS,
      iss: TEAM_DOMAIN,
      ...(minutesAgo != null && { iat: now - minutesAgo * MINUTE_IN_SECONDS }),
    },
  );
  const headers = { 'cf-access-jwt-assertion': token };
  return worker.fetch(new Request(`${SITE}${path}`, { headers }), {
    ...environmentFor(store, '', { 'access-rules.json': OPEN_LETTER_RULES }),
    ACCESS_AUDIENCE: AUDIENCE,
    ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
    AUTHENTICATION_MODE: 'access',
  });
}

test('ends the session of a guest two hours after the sign-in', async () => {
  for (const path of ['/', '/documents/doc-02.webp', '/api/access']) {
    const during = await visit(GUEST_EMAIL, path, SESSION_IN_MINUTES - 1);
    const after = await visit(GUEST_EMAIL, path, SESSION_IN_MINUTES);
    expect(during.status).toBe(HttpStatus.SUCCESS);
    expect(after.status).toBe(HttpStatus.UNAUTHORIZED);
    await expect(after.text()).resolves.toContain(sessionEndedText(GUEST_SESSION_IN_HOURS));
  }
});

test('refuses a guest whose token does not say when the session began', async () => {
  const { status } = await visit(GUEST_EMAIL, '/', null);
  expect(status).toBe(HttpStatus.UNAUTHORIZED);
});

test('signs the guest out of Access before the new sign-in', async () => {
  const page = await visit(GUEST_EMAIL, '/?person=aunt', LATER_IN_MINUTES);
  const text = await page.text();
  expect(text).toContain(copy.access.sessionEndedTitle);
  expect(text).toContain(
    `<a href="/cdn-cgi/access/logout?returnTo=https%3A%2F%2Fsite.test%2F">${copy.access.signInAgain}</a>`,
  );
});

test('keeps the session of the family as long as Access keeps it', async () => {
  for (const email of [RELATIVE_EMAIL, ADMINISTRATOR_EMAIL]) {
    const { status } = await visit(email, '/', LATER_IN_MINUTES);
    expect(status).toBe(HttpStatus.SUCCESS);
  }
});
