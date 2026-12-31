import { expect, test } from 'vitest';
import { markedMarkup } from '#source/client/scenes/documents/found-text';
import { searchedWords } from '#source/client/search/found-words';

test.each([
  {
    html: '<a href="moinho">Moinho</a> novo',
    marked: '<a href="moinho"><mark class="found-word" data-closest>Moinho</mark></a> novo',
    searchText: 'moinho',
  },
  {
    html: '<i>moi</i><i>nho</i>',
    marked:
      '<i><mark class="found-word" data-closest>moi</mark></i><i><mark class="found-word" data-closest>nho</mark></i>',
    searchText: 'moinho',
  },
  { html: 'Pai &amp; filho', marked: 'Pai &amp; filho', searchText: 'amp' },
  { html: 'Nada', marked: 'Nada', searchText: 'moinho' },
])('marks "$searchText" in $html', ({ html, marked, searchText }) => {
  expect(markedMarkup(html, searchedWords(searchText))).toBe(marked);
});
