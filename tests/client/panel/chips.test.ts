import { expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { chipsHtml } from '#source/client/panel/chips';
import { familyWith } from '#tests/support/linked-family';

test('uses two columns only for several short names', () => {
  setFamily(familyWith({}));
  expect(chipsHtml(['father', 'mother'])).toContain('data-columns="two"');
  expect(chipsHtml(['father'])).toContain('data-columns="one"');
  expect(chipsHtml(['father', 'child'])).toContain('data-columns="one"');
});
