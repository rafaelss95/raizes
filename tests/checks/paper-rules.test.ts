import { expect, test } from 'vitest';
import type { StoredDocument, StoredFamily, StoredPerson } from '#source/family-file/stored-family';
import { paperProblems, sourcePageProblems } from '#source/checks/paper-rules';
import { familyWith } from '#tests/support/linked-family';
import { recordedDocument } from '#tests/support/recorded-document';
import { sampleRecord } from '#tests/support/sample-document';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const ADDRESS = 'https://records.test/1';
const REPEATED = 'Person 1 of the family data has a link that repeats a document';
const paths = ['thumbnail.webp'];
const passage = { box: [0, 0, 1, 1] as const, lines: [], sheet: 0 };
const link = { address: ADDRESS, title: 'Baptism' };

function problemsWith(changes: Partial<StoredFamily>): ReadonlyArray<string> {
  return paperProblems(JSON.stringify(storedFamilyWith(changes)), paths);
}

function linkProblems(
  document: Partial<StoredDocument>,
  changes: Partial<StoredPerson> = {},
): ReadonlyArray<string> {
  const people = [storedPerson('start', { links: [link], ...changes })];
  return problemsWith({ documents: [sampleRecord(document)], people });
}

test('takes a complete document, and skips a closed file', () => {
  expect(
    problemsWith({ documents: [recordedDocument([], { passages: [passage] })] }),
  ).toStrictEqual([]);
  expect(paperProblems('closed', paths)).toStrictEqual([]);
});

test('refuses a document with a new kind, a missing picture, or no record', () => {
  const sheet = { file: 'documents/doc-01.webp', height: 1, offset: 0, spine: 0, width: 1 };
  const document = {
    kind: 'Bilhete',
    passages: [passage],
    sheets: [{ ...sheet, page: [0, 0, 1, 1] as const }],
  };
  expect(problemsWith({ documents: [sampleRecord(document)] })).toStrictEqual([
    'Document 1 of the family data has a kind that no group of the archive has; add it to archive-texts.ts',
    'Document 1 of the family data has no picture',
    'Document 1 of the family data has a transcription without a record of what it says',
  ]);
});

test('refuses a link to a document that the person already has', () => {
  expect(linkProblems({ ownerIds: ['start'] })).toStrictEqual([REPEATED]);
  expect(linkProblems({ people: ['start'] })).toStrictEqual([REPEATED]);
  expect(linkProblems({}, { sources: ['{document:baptism}'] })).toStrictEqual([REPEATED]);
  expect(
    linkProblems({ address: '', ownerIds: ['start'], sheetAddresses: [ADDRESS] }),
  ).toStrictEqual([REPEATED]);
  expect(linkProblems({})).toStrictEqual([]);
});

test('refuses a link to a record of an index, which the archive already shows', () => {
  const record = { address: ADDRESS, id: 'index', kind: 'Batismo', location: '', ownerIds: [] };
  const indexRecords = [{ ...record, people: [], title: 'Index', year: '1901' }];
  const people = [storedPerson('start', { links: [link] })];
  expect(problemsWith({ indexRecords, people })).toStrictEqual([REPEATED]);
});

test('refuses a page that is the source of nobody, or that is there twice', () => {
  const pages = ['Shelf 1', 'Shelf 2'].map((text) => ({ address: ADDRESS, text }));
  const family = familyWith({
    aunt: { mentions: [{ title: 'Shelf 2', year: '1900' }] },
    child: { sources: ['Shelf 1'] },
  });
  expect(sourcePageProblems(family)).toStrictEqual([]);
  expect(sourcePageProblems({ ...family, sourcePages: pages })).toStrictEqual([]);
  const wrongPages = [
    pages,
    { address: ADDRESS, text: 'Shelf 1' },
    { address: ADDRESS, text: 'Lost' },
  ];
  expect(sourcePageProblems({ ...family, sourcePages: wrongPages.flat() })).toStrictEqual([
    'Source page 3 of the family data repeats another one',
    'Source page 4 of the family data is the source of nobody',
  ]);
});
