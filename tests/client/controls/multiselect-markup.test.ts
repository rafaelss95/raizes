import { expect, test } from 'vitest';
import { multiselectHtml, optionsHtml } from '#source/client/controls/multiselect-markup';
import { controlsCopy } from '#source/client/texts/controls-texts';

const option = { count: 3, otherNames: ['Zé'], text: 'Um & dois', value: 'one' };

test('writes the count and keeps the other names for the search', () => {
  const html = optionsHtml([option]);
  expect(html).toContain('Um &amp; dois <small class="option-count">3</small>');
  expect(html).toContain('data-text="Um &amp; dois Zé"');
  expect(html).toContain(controlsCopy.onlyThis);
});

test('has a search only when asked', () => {
  const look = { label: 'Nome', name: 'sample', options: [option] };
  expect(multiselectHtml({ ...look, hasSearch: true })).toContain(controlsCopy.nothingFound);
  expect(multiselectHtml({ ...look, hasSearch: false })).not.toContain('type="search"');
});
