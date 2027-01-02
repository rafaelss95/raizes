import { expect, test } from 'vitest';
import { accessRulesFile } from '#source/client/family/access-rules-file';
import { deadDocument, reservedFamily } from '#tests/support/reserved-family';

test('writes the rules that the Worker follows', () =>
  expect(JSON.parse(accessRulesFile(reservedFamily))).toMatchObject({
    branchesByPerson: { father: ['lago'] },
    documents: [
      { id: 'living', isOpenToGuests: false, isReserved: true, people: ['child', 'father'] },
      { id: 'dead', isOpenToGuests: false, isReserved: false },
    ],
    updates: [{ documentId: 'living', people: ['child', 'father'], update: { id: 'one' } }],
  }));

test('opens the pictures of an old document to the guests', () => {
  const old = {
    ...deadDocument,
    sheets: [],
    thumbnail: '/documents/doc-900-thumb.webp',
    year: '1900',
  };
  const text = accessRulesFile({ ...reservedFamily, documents: [old] });
  expect(JSON.parse(text)).toMatchObject({
    documents: [{ files: ['doc-900'], isOpenToGuests: true }],
  });
});
