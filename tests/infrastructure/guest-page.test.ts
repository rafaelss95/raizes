import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { guestFamily } from '#source/client/guest/guest-family';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { guestPage } from '#source/infrastructure/guest-page';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { birthEdit, childAddition } from '#tests/support/tree-entries';
import {
  ADMINISTRATOR_EMAIL,
  environmentFor,
  RELATIVE_EMAIL,
  sendJson,
} from '#tests/support/worker-calls';

const SECRET = '1950, in a secret place';
const livingChild = {
  ...childAddition,
  person: {
    ...childAddition.person,
    facts: { birth: { card: 'n. 1950', place: '', proof: null, text: SECRET } },
    name: 'Nico <script>',
  },
};

function pageWith(family: object): string {
  const text = JSON.stringify(family);
  return `<html><script data-element="family-data" type="application/json">${text}</script></html>`;
}

async function openedPage(store: MemoryStore, home = pageWith(sampleFamily)): Promise<OpenedPage> {
  const request = vi.fn<(asked: Request) => Promise<Response>>(({ url }) => {
    const isGuestPage = new URL(url).pathname === '/guest/';
    const html = isGuestPage ? pageWith(guestFamily(sampleFamily)) : home;
    const headers = { 'content-type': 'text/html', etag: isGuestPage ? '"guest"' : '"home"' };
    return Promise.resolve(new Response(html, { headers }));
  });
  const environment = { ...environmentFor(store, RELATIVE_EMAIL), ASSETS: { fetch: request } };
  const response = await guestPage(environment, new Request('http://localhost/'));
  return { requestCount: request.mock.calls.length, response, text: await response.text() };
}

async function save(store: MemoryStore, id: string, change: object): Promise<void> {
  await sendJson(store, 'POST', '/api/tree-changes', {
    change,
    email: ADMINISTRATOR_EMAIL,
    id,
    suggestionId: '',
  });
}

test('sends the built page while nothing changed', async () => {
  const { requestCount, response, text } = await openedPage(memoryStore());
  expect(requestCount).toBe(1);
  expect(response.headers.get('etag')).toBe('"guest"');
  expect(text).toBe(pageWith(guestFamily(sampleFamily)));
});

test('shows the guest a change about the dead, and only the name of the living', async () => {
  const store = memoryStore();
  await save(store, '00000001', birthEdit);
  await save(store, '00000002', livingChild);
  const { response, text } = await openedPage(store);
  expect(text).toContain('1931, Ilha');
  expect(text).toContain(String.raw`Nico \u003cscript>`);
  expect(text).not.toContain(SECRET);
  expect(text).not.toContain(ADMINISTRATOR_EMAIL);
  expect(response.headers.get('etag')).toBeNull();
  expect(response.headers.get('cache-control')).toBe('private, no-store');
});

test('keeps the page of the guest until the tree changes again', async () => {
  const store = memoryStore();
  await save(store, '00000001', birthEdit);
  const first = await openedPage(store);
  const second = await openedPage(store, 'broken');
  expect(second.text).toBe(first.text);
  await save(store, '00000002', childAddition);
  const third = await openedPage(store);
  expect(third.text).toContain(childAddition.person.name);
});

test('fails instead of showing more than it should', async () => {
  const store = memoryStore();
  await save(store, '00000001', birthEdit);
  await expect(openedPage(store, 'broken')).rejects.toThrow(UnreadableFamilyError);
});

type OpenedPage = { requestCount: number; response: Response; text: string };
