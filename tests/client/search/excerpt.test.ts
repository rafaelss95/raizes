import { expect, test } from 'vitest';
import { excerptHtml, markedHtml } from '#source/client/search/excerpt';
import { foundWords, searchedWords, wordsOf } from '#source/client/search/found-words';

const LONGEST_EXCERPT = 200;
const WORDS_AROUND = 40;
const nothing = { closest: [], every: [] };

function excerptOf(text: string, searchText: string): string {
  return excerptHtml(text, foundWords(wordsOf(text), searchedWords(searchText)) ?? nothing);
}

test('marks the words of a short text and escapes it', () => {
  expect(excerptOf('Moinho & <casa> do moinho', 'moinho')).toBe(
    '<mark class="found-word">Moinho</mark> &amp; &lt;casa&gt; do <mark class="found-word">moinho</mark>',
  );
});

test('cuts a long text between words around the found one', () => {
  const text = `${'antes '.repeat(WORDS_AROUND)}moinho ${'depois '.repeat(WORDS_AROUND)}`.trim();
  const excerpt = excerptOf(text, 'moinho');
  expect(excerpt).toMatch(/^…antes .*<mark class="found-word">moinho<\/mark>.* depois…$/u);
  expect(excerpt.length).toBeLessThan(LONGEST_EXCERPT);
});

test('starts at the beginning when nothing is marked', () => {
  expect(excerptHtml('Uma casa', nothing)).toBe('Uma casa');
  expect(markedHtml('Uma  casa', [])).toBe('Uma casa');
});
