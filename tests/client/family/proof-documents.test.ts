import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { DocumentRole } from '#source/client/family/document-record';
import { setFamily } from '#source/client/family/family-store';
import { proofDocumentIds } from '#source/client/family/proof-documents';
import { baptism, bookFamily } from '#tests/support/book-family';
import { citedPerson } from '#tests/support/recorded-document';

const child = citedPerson('girl', { match: { personId: 'child' } });
const father = citedPerson('man', {
  match: { personId: 'father' },
  of: 'girl',
  role: DocumentRole.FATHER,
});

function proofsAmong(documents: ReadonlyArray<FamilyDocument>): ReadonlyArray<string> {
  setFamily({ ...bookFamily, documents });
  return [...proofDocumentIds()];
}

test('takes the document that names both parents before the ones with one of them', () => {
  const half = { ...baptism, id: 'half', record: { facts: [], people: [child, father] } };
  expect(proofsAmong([half, baptism])).toStrictEqual(['baptism']);
  expect(proofsAmong([half])).toStrictEqual(['half']);
});

test('takes the shortest of the documents that prove the same', () => {
  const short = { ...baptism, id: 'short', sheets: baptism.sheets.slice(0, 1) };
  expect(proofsAmong([baptism, short])).toStrictEqual(['short']);
});

test('reads the parent of a cited child', () => {
  const people = [
    citedPerson('man', { match: { personId: 'father' } }),
    citedPerson('girl', { match: { personId: 'child' }, of: 'man', role: DocumentRole.CHILD }),
  ];
  expect(proofsAmong([{ ...baptism, record: { facts: [], people } }])).toStrictEqual(['baptism']);
});

test('leaves out clues, probable people, and parents that the tree does not have', () => {
  const probable = { ...father, match: { isProbable: true, personId: 'father' } };
  const stranger = { ...father, match: { personId: 'companion' } };
  const documents = [
    { ...baptism, isClue: true },
    { ...baptism, id: 'probable', record: { facts: [], people: [child, probable] } },
    { ...baptism, id: 'stranger', record: { facts: [], people: [child, stranger] } },
  ];
  expect(proofsAmong(documents)).toStrictEqual([]);
});
