import { expect, test } from 'vitest';
import { documentRecordProblems } from '#source/checks/document-record-rules';
import { familyFromFile } from '#source/family-file/computed-family';
import { storedFamilyWith } from '#tests/support/stored-family';

const firstLines = { firstLine: 0, lastLine: 1, passage: 0 };
const child = { id: '1', name: 'Marina Souza', places: [firstLines], role: 'baptized' };

function filiationProblems(filiation: string): ReadonlyArray<string> {
  return problemsWith(
    { facts: [], people: [{ ...child, filiation }] },
    'na Souza, filha illegitima',
  );
}

function problemsWith(record?: object, lastLine = 'na Souza, filha'): ReadonlyArray<string> {
  const lines = [{ text: 'baptizei a [Mari-|x]' }, { text: lastLine }];
  const documents = [
    {
      modernText: '',
      ownerIds: [],
      passages: [{ lines }],
      people: [],
      record,
      sheets: [],
      title: 'Batismo',
      year: '1901',
    },
  ];
  const family = familyFromFile(JSON.stringify({ ...storedFamilyWith({}), documents }));
  return family == null
    ? ['no family']
    : documentRecordProblems(family).map((problem) =>
        problem.replace('Document 1 of the family data has ', ''),
      );
}

test('accepts a name split between two lines, and a document without a record', () => {
  const fact = { kind: 'baptism', of: '1', places: [firstLines] };
  expect(problemsWith({ facts: [fact], people: [child] })).toStrictEqual([]);
  expect(problemsWith()).toStrictEqual([]);
});

test('refuses what the transcription does not have', () => {
  const people = [
    { ...child, name: 'Marina Costa' },
    { ...child, id: '2', places: [] },
    { ...child, id: '3', places: [{ firstLine: 0, lastLine: 2, passage: 0 }] },
  ];
  const fact = { kind: 'record', places: [{ firstLine: 1, lastLine: 0, passage: 0 }] };
  expect(problemsWith({ facts: [fact], people })).toStrictEqual([
    'a fact without its lines in the transcription',
    'a name that its lines do not have',
    'a cited person without lines in the transcription',
    'a cited person without lines in the transcription',
  ]);
});

test('refuses a filiation that the transcription does not have', () => {
  const problem = 'a filiation that its lines do not have';
  expect(filiationProblems('illegitimate')).toStrictEqual([]);
  expect(filiationProblems('legitimate')).toStrictEqual([problem]);
  expect(filiationProblems('natural')).toStrictEqual([problem]);
});

test('refuses unknown people, places, and roles', () => {
  const place = { name: 'Longe', placeId: 'nowhere' };
  const people = [
    { ...child, match: { isProbable: true, personId: 'nobody' } },
    { ...child, of: '9', residence: place, role: 'friend' },
  ];
  const fact = { kind: 'party', place, places: [] };
  expect(problemsWith({ facts: [fact], people })).toStrictEqual([
    'two cited people with the same id',
    'a role about someone it does not cite',
    'a fact of an unknown kind',
    'a fact at an unknown place',
    'a cited person matched to nobody in the tree',
    'a probable match without a reason',
    'a cited person with an unknown role',
    'a cited person at an unknown place',
  ]);
});

test('refuses a matter of an unknown kind, at an unknown place, or without a text', () => {
  const matters = [
    { kind: 'arrest', text: 'A text' },
    { kind: 'other', placeId: 'nowhere', text: '' },
  ];
  expect(problemsWith({ facts: [], matters, people: [] })).toStrictEqual([
    'a matter of an unknown kind',
    'a matter at an unknown place',
    'a matter without a text',
  ]);
});

test('refuses an unread field that a person does not have', () =>
  expect(problemsWith({ facts: [], people: [{ ...child, unread: ['shoe'] }] })).toContain(
    'an unread field that a cited person does not have',
  ));

test('refuses a mistake that the transcription does not have', () => {
  const mistake = { kind: 'paper', personIds: [], proof: 'The index.', right: 'Lima' };
  const mistakes = [
    { ...mistake, written: '"Marina Souza"' },
    { ...mistake, written: '"Marina Costa"' },
  ];
  expect(problemsWith({ facts: [], mistakes, people: [] })).toStrictEqual([
    'a mistake about nobody of the tree',
    'a mistake about nobody of the tree',
    'a mistake that its transcription does not have',
  ]);
});
