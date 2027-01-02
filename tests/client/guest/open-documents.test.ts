import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { openDocumentIds } from '#source/client/guest/open-documents';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleDocument } from '#tests/support/scene-family';

const [firstSheet] = sampleDocument.sheets;

function oldDocument(changes: Partial<FamilyDocument> = {}): FamilyDocument {
  return {
    ...sampleDocument,
    ownerIds: ['grandfather'],
    sheets: sheetsOf('documents/doc-900.webp'),
    thumbnail: '/documents/doc-900-thumb.webp',
    year: '1900',
    ...changes,
  };
}

function openIds(...documents: ReadonlyArray<FamilyDocument>): ReadonlyArray<string> {
  return [...openDocumentIds({ ...sampleFamily, documents })];
}

function sheetsOf(...files: ReadonlyArray<string>): FamilyDocument['sheets'] {
  return files.flatMap((file) => (firstSheet == null ? [] : [{ ...firstSheet, file }]));
}

function writtenOn(text: string): Partial<FamilyDocument> {
  return {
    passages: [{ box: [0, 0, 1, 1], lines: [{ box: [0, 0, 1, 1, 0, 1], text }], sheet: 0 }],
  };
}

test.each([
  ['from before 1927', {}],
  ['from the last year', { year: '1926' }],
  ['with an old year on the paper', writtenOn('Born in 1899, page 2')],
  ['that our summary links to a later year', { modernText: 'The copy of 1942 agrees' }],
])('opens by itself a document %s', (name, changes) =>
  expect(openIds(oldDocument(changes))).toStrictEqual([sampleDocument.id]),
);

test.each([
  ['from 1927', { year: '1927' }],
  ['that goes from an old year to a recent one', { year: '1920 a 1930' }],
  ['without a year', { year: 's/d' }],
  ['copied recently, as the paper says', writtenOn('Certified on 2 May 2022')],
  ['copied recently, as the archive says', { location: 'Certificate of 22/04/2024' }],
  ['with someone alive', { people: ['grandfather', 'aunt'] }],
  ['of someone alive', { ownerIds: ['aunt'] }],
  ['with a partner who is alive', { ownerIds: ['grandfather', 'grandmother'] }],
  ['that names someone alive', { modernText: 'Declared by Beto' }],
  ['with a personal number', { modernText: 'CPF 123.456.789-09' }],
  ['added on the site, which nobody built yet', { sheets: sheetsOf('/api/pictures/one') }],
])('keeps closed a document %s', (name, changes) =>
  expect(openIds(oldDocument(changes))).toStrictEqual([]),
);

test('keeps closed an old document that shares a picture with a closed one', () => {
  const recent = oldDocument({ id: 'recent', year: '1980' });
  const other = oldDocument({
    id: 'other',
    sheets: sheetsOf('documents/doc-901.webp'),
    thumbnail: '/documents/doc-901-thumb.webp',
  });
  expect(openIds(oldDocument(), recent, other)).toStrictEqual(['other']);
});

test('opens a printed page of a later year that someone reviewed, unless someone alive is there', () => {
  const reviewed = {
    location: 'Printed in 1949',
    sheets: sheetsOf('documents/doc-872.webp'),
    thumbnail: '/documents/doc-872-thumb.webp',
  };
  expect(openIds(oldDocument(reviewed))).toStrictEqual([sampleDocument.id]);
  expect(openIds(oldDocument({ ...reviewed, people: ['aunt'] }))).toStrictEqual([]);
});
