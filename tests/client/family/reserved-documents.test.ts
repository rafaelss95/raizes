import { beforeEach, expect, test } from 'vitest';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { readableDocuments } from '#source/client/family/readable-documents';
import { memberFamily, reservedIdsOf } from '#source/client/family/reserved-documents';
import { deadDocument, livingDocument, reservedFamily } from '#tests/support/reserved-family';

beforeEach(() => {
  setFamily(reservedFamily);
});

test('reserves the documents of the living, unless the data says something else', () => {
  expect([...reservedIdsOf(reservedFamily)]).toStrictEqual(['living']);
  const documents = [
    { ...livingDocument, access: DocumentAccess.FAMILY },
    { ...deadDocument, access: DocumentAccess.RESERVED },
  ];
  expect([...reservedIdsOf({ ...reservedFamily, documents })]).toStrictEqual(['dead']);
});

test('writes the page of the family without what a reserved document says', () => {
  const shown = memberFamily(reservedFamily);
  const text = JSON.stringify(shown);
  expect(text).not.toContain(livingDocument.title);
  expect(text).not.toContain(livingDocument.address);
  expect(shown.updates).toStrictEqual([]);
  expect(shown.documents).toMatchObject([
    { access: DocumentAccess.LOCKED, id: 'living' },
    { id: 'dead' },
  ]);
  setFamily(shown);
  expect(readableDocuments().map(({ id }) => id)).toStrictEqual(['dead']);
});
