import { expect, test } from 'vitest';
import { searchesIn, searchProblems } from '#source/checks/search-rules';
import { SearchOutcome } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

const search = {
  createdAt: '2026-01-02T00:00:00Z',
  outcome: SearchOutcome.EMPTY,
  personIds: ['child'],
  text: 'Livro 1, sem o nome.',
};

test('reads a list, drops blank entries and what speaks of health', () => {
  const written = [search, { ...search, text: '' }, { ...search, text: 'Livro 2, febre.' }, 'lost'];
  expect(searchesIn(JSON.stringify(written))).toStrictEqual([
    search,
    { ...search, text: 'Livro 2,' },
    'lost',
  ]);
  expect(searchesIn('{}')).toBeNull();
});

test('accepts a search about a person of the tree, or about a whole place', () => {
  expect(searchProblems(sampleFamily, [search, { ...search, personIds: [] }])).toStrictEqual([]);
});

test.each([
  [{ outcome: 'lost' }, 'has an unknown outcome'],
  [{ createdAt: 'soon' }, 'has no moment'],
  [{ text: '' }, 'has no text'],
  [{ outcome: SearchOutcome.FOUND, place: 'Livro 1' }, 'has no place or no title'],
  [{ text: 'Morreu de febre.' }, 'speaks of health'],
  [{ personIds: ['nobody'] }, 'names someone outside the tree'],
])('refuses %o', (changes, problem) => {
  expect(searchProblems(sampleFamily, [{ ...search, ...changes }])).toStrictEqual([
    `Search 1 of the family data ${problem}`,
  ]);
});
