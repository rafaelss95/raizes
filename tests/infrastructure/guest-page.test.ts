import { expect, test, vi } from 'vitest';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { readingTextsFile, withoutReadingTexts } from '#source/client/family/reading-texts';
import { guestFamily } from '#source/client/guest/guest-family';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { guestPage, guestTexts } from '#source/infrastructure/guest-page';
import { HttpStatus } from '#source/infrastructure/http-status';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleDocument } from '#tests/support/scene-family';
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

function answering(status: HttpStatus): Environment['ASSETS'] {
  return { fetch: () => Promise.resolve(new Response(null, { status })) };
}

async function openedPage(
  store: MemoryStore,
  home = pageWith(sampleFamily),
  texts = '',
  open = guestPage,
): Promise<OpenedPage> {
  const fetchFile = vi.fn<(asked: Request) => Promise<Response>>(({ url }) => {
    const { pathname } = new URL(url);
    if (pathname.startsWith('/document-texts/')) {
      return Promise.resolve(new Response(texts));
    }
    const isGuestPage = pathname === '/guest/';
    const html = isGuestPage ? pageWith(guestFamily(sampleFamily)) : home;
    const headers = { 'content-type': 'text/html', etag: isGuestPage ? '"guest"' : '"home"' };
    return Promise.resolve(new Response(html, { headers }));
  });
  const environment = { ...environmentFor(store, RELATIVE_EMAIL), ASSETS: { fetch: fetchFile } };
  const response = await open(environment, request());
  return { requestCount: fetchFile.mock.calls.length, response, text: await response.text() };
}

function request(): Request {
  return new Request('http://localhost/');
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

test('judges a document by its texts, which the page of the family does not have', async () => {
  const open = {
    ...sampleDocument,
    ownerIds: [],
    passages: [],
    people: [],
    sheets: [],
    thumbnail: '/documents/doc-02.webp',
  };
  const home = pageWith({ ...sampleFamily, documents: [withoutReadingTexts(open)] });
  const secret = { ...open, modernText: 'CPF 123.456.789-09' };
  const store = memoryStore();
  await save(store, '00000001', birthEdit);
  await expect(openedPage(store, home)).rejects.toThrow(UnreadableFamilyError);
  const closed = await openedPage(store, home, readingTextsFile([secret]));
  expect(closed.text).not.toContain(open.title);
  await save(store, '00000002', childAddition);
  const shown = await openedPage(store, home, readingTextsFile([open]));
  expect(shown.text).toContain(open.title);
  expect(shown.text).not.toContain(open.modernText);
  const texts = await openedPage(store, 'broken', '', guestTexts);
  expect(texts.text).toContain(open.modernText);
});

test('sends the built texts while nothing changed, and says when they are the same', async () => {
  const { requestCount, response, text } = await openedPage(
    memoryStore(),
    'broken',
    'built texts',
    guestTexts,
  );
  expect(requestCount).toBe(1);
  expect(response.headers.get('cache-control')).toBe('private, no-cache');
  expect(text).toBe('built texts');
  const same = {
    ...environmentFor(memoryStore(), RELATIVE_EMAIL),
    ASSETS: answering(HttpStatus.SAME_AS_BEFORE),
  };
  await expect(guestTexts(same, request())).resolves.toMatchObject({
    status: HttpStatus.SAME_AS_BEFORE,
  });
  const lost = { ...same, ASSETS: answering(HttpStatus.NOT_FOUND) };
  await expect(guestTexts(lost, request())).rejects.toThrow(UnreadableFamilyError);
});

test('takes the text of a document reserved later out of the page and out of the texts', async () => {
  const letter = {
    ...sampleDocument,
    sheets: [],
    thumbnail: '/documents/doc-02.webp',
    year: '1900',
  };
  const home = pageWith({ ...sampleFamily, documents: [withoutReadingTexts(letter)] });
  const store = memoryStore();
  await store.put('document-levels', JSON.stringify({ [letter.id]: true }));
  const page = await openedPage(store, home, readingTextsFile([letter]));
  const texts = await openedPage(store, home, readingTextsFile([letter]), guestTexts);
  expect(page.text).not.toContain(letter.title);
  expect(texts.text).toBe('{"documents":[]}');
});

type OpenedPage = { requestCount: number; response: Response; text: string };
