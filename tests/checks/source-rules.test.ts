import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { sourceProblems } from '#source/checks/source-rules';
import { familyWith } from '#tests/support/linked-family';
import { sampleRecord } from '#tests/support/sample-document';

const documents = [sampleRecord()];

function problemsWith(child: Partial<Person>): ReadonlyArray<string> {
  return sourceProblems({ ...familyWith({ child }), documents });
}

test('takes known people, documents, and pages', () => {
  const factSources = { birth: ['baptism', 'https://books.test'] };
  const godparents = [{ personId: 'aunt' }, { name: 'Rui' }];
  expect(
    problemsWith({ factSources, godparents, sources: ['Baptism of Ana, 1901'] }),
  ).toStrictEqual([]);
});

test('refuses who and what does not exist', () => {
  const factSources = { birth: ['nowhere'] };
  expect(
    problemsWith({
      factSources,
      godparents: [{ personId: 'nobody' }],
      sources: ['Baptism of Ana'],
    }),
  ).toStrictEqual([
    'Person 1 of the family data has an unknown godparent',
    'Person 1 of the family data has a fact with an unknown source',
    'Person 1 of the family data has a source that repeats a document title without a link',
  ]);
});

test('refuses two documents with the same label', () => {
  const repeated = [sampleRecord(), sampleRecord({ id: 'other' })];
  expect(sourceProblems({ ...familyWith({}), documents: repeated })).toStrictEqual([
    'Two documents have the same title and year',
  ]);
});
