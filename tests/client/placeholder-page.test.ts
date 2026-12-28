import { expect, test } from 'vitest';
import { placeholderPage } from '#source/client/placeholder-page';
import { copy } from '#source/copy';

test('shows the name of the site and keeps search engines away', () => {
  const page = placeholderPage();
  expect(page).toContain(`<h1>${copy.text.siteName}</h1>`);
  expect(page).toContain(`<p>${copy.text.pageInPreparation}</p>`);
  expect(page).toContain('<meta name="robots" content="noindex, nofollow">');
});
