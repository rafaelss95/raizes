import { expect, test, vi } from 'vitest';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { HttpStatus } from '#source/infrastructure/http-status';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import { GUEST_TEXTS, siteAssets } from '#tests/support/site-assets';
import { ADMINISTRATOR_EMAIL, environmentFor, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const ADDRESS = 'http://localhost/api/documents/texts';
const GUEST_ADDRESS = 'http://localhost/api/documents/guest-texts';
const GUEST_EMAIL = 'guest@example.test';
const LETTER = 'What the letter says';
const RECORD = 'What the record says';

function ask(
  store: MemoryStore,
  { address = ADDRESS, assets = siteAssets(), email, tag = '' }: Ask,
): Promise<Response> {
  const request = new Request(address, { headers: { 'if-none-match': tag } });
  return worker.fetch(request, { ...environmentFor(store, email), ASSETS: assets });
}

async function reserveLetter(store: MemoryStore): Promise<void> {
  await store.put('document-levels', JSON.stringify({ letter: true }));
}

function tagOf({ headers }: Response): string {
  return headers.get('etag') ?? '';
}

test('sends each person only the texts that they may read', async () => {
  const store = memoryStore();
  const forOwner = await ask(store, { email: ADMINISTRATOR_EMAIL });
  const forRelative = await ask(store, { email: RELATIVE_EMAIL });
  await expect(forOwner.json()).resolves.toMatchObject({
    documents: [
      { id: 'letter', modernText: LETTER },
      { id: 'record', modernText: RECORD },
    ],
  });
  const text = await forRelative.text();
  expect(text).toContain(LETTER);
  expect(text).not.toContain(RECORD);
});

test('takes out the text of a document that was reserved later', async () => {
  const store = memoryStore();
  await reserveLetter(store);
  const response = await ask(store, { email: RELATIVE_EMAIL });
  await expect(response.json()).resolves.toStrictEqual({ documents: [] });
});

test('refuses a guest', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, { text: '{"expiresAt":null,"kind":"guest"}' });
  const response = await ask(store, { email: GUEST_EMAIL });
  expect(response.status).toBe(HttpStatus.FORBIDDEN);
  await expect(response.text()).resolves.not.toContain(LETTER);
});

test('sends a guest and the family the texts of the guests, and nothing else', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, { text: '{"expiresAt":null,"kind":"guest"}' });
  const answers = await Promise.all(
    [GUEST_EMAIL, RELATIVE_EMAIL].map(async (email) => {
      const response = await ask(store, { address: GUEST_ADDRESS, email });
      return response.text();
    }),
  );
  expect(new Set(answers)).toStrictEqual(new Set([GUEST_TEXTS]));
});

test('sends the texts again only when they or the locks change', async () => {
  const store = memoryStore();
  const first = await ask(store, { email: RELATIVE_EMAIL });
  const tag = tagOf(first);
  expect(first.headers.get('cache-control')).toBe('private, no-cache');
  const second = await ask(store, { email: RELATIVE_EMAIL, tag });
  expect(second.status).toBe(HttpStatus.SAME_AS_BEFORE);
  await expect(second.text()).resolves.toBe('');
  await reserveLetter(store);
  const third = await ask(store, { email: RELATIVE_EMAIL, tag });
  expect(third.status).toBe(HttpStatus.SUCCESS);
});

test('fails when the texts are not in the site, instead of sending none', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const assets = {
    fetch: (): Promise<Response> =>
      Promise.resolve(new Response(null, { status: HttpStatus.NOT_FOUND })),
  };
  const response = await ask(memoryStore(), { assets, email: RELATIVE_EMAIL });
  expect(response.status).toBe(HttpStatus.FAILURE);
});

type Ask = { address?: string; assets?: Environment['ASSETS']; email: string; tag?: string };
