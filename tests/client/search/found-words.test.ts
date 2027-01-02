import { expect, test } from 'vitest';
import { foundWords, searchedWords, wordsOf } from '#source/client/search/found-words';

const DISTANT = 8;

function closestIn(text: string, searchText: string): string | null {
  const found = foundWords(wordsOf(text), searchedWords(searchText));
  return found == null
    ? null
    : found.closest.map(({ end, start }) => text.slice(start, end)).join(' ');
}

test.each([
  { closest: 'Ferreiro', searchText: 'ferreiro', text: 'O Ferreiro da vila' },
  { closest: 'fregueses', searchText: 'freg', text: 'Os fregueses' },
  { closest: null, searchText: 'ana', text: 'Na semana santa' },
  { closest: null, searchText: 'na', text: 'Na semana santa' },
  { closest: 'Porto Velho', searchText: 'velho porto', text: 'Porto, e o Porto Velho' },
  { closest: 'Porto Velho', searchText: 'porto do velho', text: 'Porto Velho' },
  { closest: null, searchText: 'porto cais', text: `Porto ${'e mais '.repeat(DISTANT)} cais` },
])('finds $closest for "$searchText"', ({ closest, searchText, text }) =>
  expect(closestIn(text, searchText)).toBe(closest),
);

test('keeps every place where the words are together', () => {
  const found = foundWords(wordsOf('mar azul, mar verde, mar azul'), searchedWords('mar'));
  expect(found?.allWords).toHaveLength('abc'.length);
  expect(found?.closest).toHaveLength(1);
});
