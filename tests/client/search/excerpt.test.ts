import { expect, test } from 'vitest';
import type { FoundWords } from '#source/client/search/found-words';
import { excerptPieces, markedPieces } from '#source/client/search/excerpt';
import { foundWords, searchedWords, wordsOf } from '#source/client/search/found-words';

const LONGEST_EXCERPT = 200;
const WORDS_AROUND = 40;
const nothing = { allWords: [], closest: [] };

function excerptOf(text: string, searchText: string): string {
  return excerptPieces(text, foundIn(text, searchText))
    .map((piece) => (piece.isFound ? `[${piece.text}]` : piece.text))
    .join('');
}

function foundIn(text: string, searchText: string): FoundWords {
  return foundWords(wordsOf(text), searchedWords(searchText)) ?? nothing;
}

test('marks the words of a short text and keeps its signs', () =>
  expect(excerptOf('Moinho & <casa> do moinho', 'moinho')).toBe('[Moinho] & <casa> do [moinho]'));

test('cuts a long text between words around the found one', () => {
  const text = `${'antes '.repeat(WORDS_AROUND)}moinho ${'depois '.repeat(WORDS_AROUND)}`.trim();
  const excerpt = excerptOf(text, 'moinho');
  expect(excerpt).toMatch(/^…antes .*\[moinho\].* depois…$/u);
  expect(excerpt.length).toBeLessThan(LONGEST_EXCERPT);
});

test('starts at the beginning when nothing is marked', () => {
  expect(excerptPieces('Uma casa', nothing)).toStrictEqual([{ isFound: false, text: 'Uma casa' }]);
  expect(markedPieces('Uma  casa', [])).toStrictEqual([{ isFound: false, text: 'Uma casa' }]);
});

test('splits a text into the found words and the rest', () => {
  const text = 'O moinho velho';
  expect(excerptPieces(text, foundIn(text, 'moinho'))).toStrictEqual([
    { isFound: false, text: 'O ' },
    { isFound: true, text: 'moinho' },
    { isFound: false, text: ' velho' },
  ]);
});
