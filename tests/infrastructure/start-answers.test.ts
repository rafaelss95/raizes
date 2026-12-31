import { expect, test } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson } from '#source/infrastructure/json-values';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import { birthEdit } from '#tests/support/tree-entries';
import {
  ADMINISTRATOR_EMAIL,
  environmentFor,
  RELATIVE_EMAIL,
  sendJson,
} from '#tests/support/worker-calls';

const ANSWERS_PATTERN = /<script data-element="start-answers"[^>]*>(?<answers>.*)<\/script>$/su;
const EDIT_ID = '11111111-2222-4333-8444-555555555555';
const FAMILY_TAG = '"family"';
const GUEST_EMAIL = 'guest@example.test';
const GUEST_TAG = '"guest"';

function visit(
  store: MemoryStore,
  { email = RELATIVE_EMAIL, pageTag = FAMILY_TAG, tag = '' }: Visit = {},
): Promise<Response> {
  const fetchAsset = (request: Request): Promise<Response> => {
    const isGuest = new URL(request.url).pathname === '/guest/';
    const etag = isGuest ? GUEST_TAG : pageTag;
    return Promise.resolve(
      request.headers.get('if-none-match') === etag
        ? new Response(null, { status: HttpStatus.SAME_AS_BEFORE })
        : new Response(isGuest ? 'guest page' : 'family page', { headers: { etag } }),
    );
  };
  return worker.fetch(new Request('http://localhost/', { headers: { 'if-none-match': tag } }), {
    ...environmentFor(store, email),
    ASSETS: { fetch: fetchAsset },
  });
}

async function answersOf(response: Response): Promise<unknown> {
  return parsedJson(ANSWERS_PATTERN.exec(await response.text())?.groups?.answers ?? null);
}

async function saveEdit(store: MemoryStore): Promise<void> {
  await sendJson(store, 'POST', '/api/tree-changes', {
    change: birthEdit,
    email: ADMINISTRATOR_EMAIL,
    id: EDIT_ID,
    suggestionId: '',
  });
}

function tagOf({ headers }: Response): string {
  return headers.get('etag') ?? '';
}

test('sends the answers that the page needs to start', async () => {
  const response = await visit(memoryStore());
  await expect(answersOf(response)).resolves.toMatchObject({
    '/api/access': { canManageAccess: false, personId: null },
    '/api/person-photos': { photos: [] },
    '/api/tree-changes': { entries: [] },
  });
});

test('sends nothing again while nothing changed', async () => {
  const store = memoryStore();
  const tag = tagOf(await visit(store));
  const response = await visit(store, { tag });
  expect(response.status).toBe(HttpStatus.SAME_AS_BEFORE);
  await expect(response.text()).resolves.toBe('');
});

test('sends the page again after an edit or a new version', async () => {
  const store = memoryStore();
  const tag = tagOf(await visit(store));
  const published = await visit(store, { pageTag: '"new"', tag });
  expect(published.status).toBe(HttpStatus.SUCCESS);
  await saveEdit(store);
  const edited = await visit(store, { tag });
  expect(edited.status).toBe(HttpStatus.SUCCESS);
  await expect(edited.text()).resolves.toContain(EDIT_ID);
});

test('never answers a guest with the page of the family', async () => {
  const store = memoryStore();
  const tag = tagOf(await visit(store));
  store.entries.set(`acesso:${GUEST_EMAIL}`, {
    text: JSON.stringify({ expiresAt: null, kind: 'guest' }),
  });
  const response = await visit(store, { email: GUEST_EMAIL, tag });
  expect(response.status).toBe(HttpStatus.SUCCESS);
  await expect(response.text()).resolves.toBe('guest page');
});

type Visit = { email?: string; pageTag?: string; tag?: string };
