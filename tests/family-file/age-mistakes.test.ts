import { expect, test } from 'vitest';
import type { Discovery } from '#source/client/family/family-types';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { DocumentFactKind } from '#source/client/family/document-record';
import { DiscoveryTopic, Proof } from '#source/client/family/family-types';
import { ageMistakes } from '#source/family-file/age-mistakes';
import { citedPerson } from '#tests/support/recorded-document';
import { householdList, householdOf } from '#tests/support/recorded-household';
import { storedPerson } from '#tests/support/stored-family';

const known = {
  birth: '05/06/1770, Porto (baptism)',
  birthProof: Proof.ORIGINAL,
  isDeceased: true,
  name: 'Abel Lago',
};

function paper(id: string, age: string, date = '04/06/1800', isProbable = false): StoredDocument {
  const match = { isProbable, personId: 'head', reason: 'The same name' };
  const facts = [{ date, kind: DocumentFactKind.MARRIAGE, places: [] }];
  const people = [citedPerson('1', { age, match })];
  return { ...householdList(date.slice(-'yyyy'.length), []), id, record: { facts, people } };
}

function mistakesIn(
  documents: ReadonlyArray<StoredDocument>,
  changes: Partial<StoredPerson> = {},
): ReadonlyArray<Discovery> {
  const people = [storedPerson('head', { ...known, ...changes })];
  return ageMistakes(householdOf(documents, { people }));
}

test('joins the papers that repeat a wrong age', () =>
  expect(mistakesIn([paper('one', 'trinta annos'), paper('two', 'trinta annos')])).toStrictEqual([
    {
      documentIds: ['one', 'two'],
      id: 'age-one-head',
      label: 'Engano na idade, 1800',
      personIds: ['head'],
      text: 'Os papéis trazem "trinta annos". O certo é 29 anos, porque nasceu em 05/06/1770.',
      title: 'Abel Lago',
      topic: DiscoveryTopic.MISTAKE,
    },
  ]));

test.each([
  { age: '29 anos', date: '04/06/1800' },
  { age: '30 anos', date: '05/06/1800' },
  { age: '30 anos', date: '01/07/1800' },
  { age: '31 anos', date: '1800' },
  { age: '8 dias', date: '04/06/1800' },
])('says nothing about $age on $date', ({ age, date }) =>
  expect(mistakesIn([paper('one', age, date)])).toStrictEqual([]),
);

test('says nothing when the person or the birth is not certain, or the person is alive', () => {
  const wrong = [paper('one', '40 anos')];
  expect(mistakesIn(wrong)).toHaveLength(1);
  expect(mistakesIn([paper('one', '40 anos', '04/06/1800', true)])).toStrictEqual([]);
  expect(mistakesIn(wrong, { birth: 'Por volta de 1770' })).toStrictEqual([]);
  expect(mistakesIn(wrong, { birthProof: Proof.BOOK })).toStrictEqual([]);
  expect(mistakesIn(wrong, { isDeceased: false })).toStrictEqual([]);
});

test('goes from the oldest paper to the newest', () => {
  const papers = [paper('new', '40 anos', '04/06/1801'), paper('old', '40 anos')];
  expect(mistakesIn(papers).map(({ documentIds }) => documentIds)).toStrictEqual([
    ['old'],
    ['new'],
  ]);
});
