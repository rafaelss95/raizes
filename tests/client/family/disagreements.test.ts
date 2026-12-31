import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import {
  clearestPair,
  DisagreementKind,
  disagreementsBetween,
  disagreementsOf,
  documentsAgainst,
} from '#source/client/family/disagreements';
import { DocumentFactKind } from '#source/client/family/document-record';
import { setFamily } from '#source/client/family/family-store';
import {
  agedPerson,
  everyLine,
  recordedDocument,
  recordedFamily,
} from '#tests/support/recorded-family';

const ofBirth = agedPerson({ age: '29 anos' });

function kindsBetween(one: FamilyDocument, other: FamilyDocument): ReadonlyArray<string> {
  setFamily(recordedFamily([one, other]));
  return disagreementsBetween(one.id, other.id).map(({ kind }) => kind);
}

function aged(id: string, age: string, date: string): FamilyDocument {
  return recordedDocument(id, { cited: [agedPerson({ age })], date });
}

function born(id: string, placeId: string): FamilyDocument {
  const { id: personNumber, name, places, role } = ofBirth;
  const match = { personId: 'aunt' };
  return recordedDocument(id, {
    cited: [
      { birthplace: { name: placeId, placeId }, id: personNumber, match, name, places, role },
    ],
  });
}

function dated(id: string, date: string): FamilyDocument {
  return {
    ...recordedDocument(id),
    record: {
      facts: [{ date, kind: DocumentFactKind.BIRTH, of: '1', places: [everyLine] }],
      people: [ofBirth],
    },
  };
}

test('finds two ages that cannot be of the same birth', () => {
  const one = aged('one', '29 anos', '18/11/1927');
  const other = aged('other', '31 anos', '31/12/1927');
  expect(kindsBetween(one, other)).toStrictEqual([DisagreementKind.BIRTH]);
  expect([...documentsAgainst('one')]).toStrictEqual(['other']);
  const [disagreement] = disagreementsOf('aunt');
  expect(disagreement?.readings.map(({ text }) => text)).toStrictEqual([
    '29 anos em 18/11/1927',
    '31 anos em 31/12/1927',
  ]);
});

test.each([
  ['ages one birthday apart', '29 anos', '30 anos', '31/12/1927'],
  ['an age told as approximate', '29 anos', 'cerca de 31 anos', '31/12/1927'],
  ['an age that is no number', '29 anos', 'maior', '31/12/1927'],
])('accepts %s', (_name, first, second, date) => {
  const one = aged('one', first, '18/11/1927');
  expect(kindsBetween(one, aged('other', second, date))).toStrictEqual([]);
});

test('accepts a place inside the other and refuses one far away', () => {
  expect(kindsBetween(born('one', 'valley'), born('other', 'shore'))).toStrictEqual([]);
  expect(kindsBetween(born('one', 'valley'), born('other', 'island'))).toStrictEqual([
    DisagreementKind.BIRTHPLACE,
  ]);
});

test('leaves out who may be another person', () => {
  const match = { isProbable: true, personId: 'aunt', reason: 'Same name' };
  const doubtful = recordedDocument('other', { cited: [agedPerson({ age: '60 anos', match })] });
  expect(kindsBetween(aged('one', '29 anos', '18/11/1927'), doubtful)).toStrictEqual([]);
});

test('opens the two exact dates before a wider distance between ages', () => {
  setFamily(
    recordedFamily([
      dated('one', '24/01/1900'),
      dated('other', '24/02/1900'),
      aged('far', '80 anos', '01/01/1910'),
    ]),
  );
  const [pair] = disagreementsOf('aunt').map((each) => clearestPair(each));
  expect(pair?.map(({ documentId }) => documentId)).toStrictEqual(['one', 'other']);
});
