import { beforeEach, expect, test, vi } from 'vitest';
import { DocumentAccess } from '#source/client/family/document-access';
import { lockedDocument } from '#source/client/family/locked-document';
import { loadUpdates } from '#source/client/notifications/updates-client';
import {
  loadDocuments,
  withLoadedDocuments,
} from '#source/client/scenes/documents/documents-client';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const closedFamily = { ...sceneFamily, documents: [lockedDocument(sampleDocument)] };

function serve(answer: () => Response, access = 'family'): void {
  vi.stubGlobal('document', { documentElement: { dataset: { access } } });
  vi.stubGlobal('fetch', () => Promise.resolve(answer()));
}

beforeEach(() => {
  serve(() => Response.json({}));
});

test('puts the documents that the visitor may open in the family', async () => {
  serve(() => Response.json({ documents: [sampleDocument, null], reservedIds: ['book'] }));
  const loaded = await loadDocuments();
  expect(withLoadedDocuments(closedFamily, loaded).documents).toStrictEqual([
    { ...sampleDocument, access: DocumentAccess.RESERVED },
  ]);
});

test('keeps the lock of a document that did not come', async () => {
  serve(() => Response.json({ documents: [], reservedIds: ['book'] }));
  const loaded = await loadDocuments();
  expect(withLoadedDocuments(closedFamily, loaded).documents).toStrictEqual(closedFamily.documents);
});

test('leaves the documents locked when the answer does not come', async () => {
  serve(() => new Response(null, { status: 500 }));
  const loaded = await loadDocuments();
  expect(withLoadedDocuments(closedFamily, loaded)).toBe(closedFamily);
});

test('reads only whole news', async () => {
  const update = { createdAt: '2026-03-04T12:00:00Z', id: 'one', title: 'News' };
  serve(() => Response.json({ updates: [update, { id: 'two' }, null] }));
  await expect(loadUpdates()).resolves.toStrictEqual([update]);
});

test('asks nothing for a guest', async () => {
  serve(() => Response.error(), 'guest');
  await expect(loadDocuments()).resolves.toBeNull();
  await expect(loadUpdates()).resolves.toStrictEqual([]);
});
