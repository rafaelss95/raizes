import { expect, test } from 'vitest';
import { foundOptions, multiselectHtml } from '#source/client/controls/multiselect-markup';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { listHtml } from '#tests/support/list-html';

const option = { count: 3, otherNames: ['Zé'], text: 'Um & dois', value: 'one' };

function found(text: string): string {
  return listHtml(foundOptions([option], () => ['one'], text));
}

test('writes the count and keeps the other names for the search', () => {
  const html = found('ze');
  expect(html).toMatch(/Um &amp; dois <[^>]+>3</u);
  expect(html).toContain('data-sole="true"');
  expect(found('tres')).toContain(controlsCopy.nothingFound);
  expect(html).toContain(controlsCopy.onlyThis);
});

test('has a search only when asked', () => {
  const look = { label: 'Nome', name: 'sample', options: [option] };
  expect(multiselectHtml({ ...look, hasSearch: true })).toContain('type="search"');
  expect(multiselectHtml({ ...look, hasSearch: false })).not.toContain('type="search"');
});
