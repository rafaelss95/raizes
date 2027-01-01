import { expect, test } from 'vitest';
import { withGlossaryMarks } from '#source/client/glossary/glossary-markup';

function marked(id: string, text: string): string {
  return `<span aria-haspopup="dialog" class="glossary-word" data-glossary-word="${id}" role="button" tabindex="0">${text}</span>`;
}

test.each([
  {
    html: 'O alferes e o alferes',
    name: 'only the first time',
    written: `O ${marked('alferes', 'alferes')} e o alferes`,
  },
  {
    html: '<a href="x">Alferes Gil</a> era alferes',
    name: 'outside the links',
    written: `<a href="x">Alferes Gil</a> era ${marked('alferes', 'alferes')}`,
  },
  {
    html: '<i>inven</i><i>tariante</i>',
    name: 'across two lines',
    written: `<i>${marked('inventariante', 'inven')}</i><i>${marked('inventariante', 'tariante')}</i>`,
  },
  { html: 'Pai &amp; filho', name: 'nothing else', written: 'Pai &amp; filho' },
])('marks $name', ({ html, written }) => {
  expect(withGlossaryMarks(html, new Set())).toBe(written);
});

test('leaves a text that is already marked as it is', () => {
  const once = withGlossaryMarks('O alferes e o alferes', new Set());
  expect(withGlossaryMarks(once, new Set())).toBe(once);
});
