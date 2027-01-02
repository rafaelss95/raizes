import { expect, test } from 'vitest';
import { placeholderPageHtml } from '#source/client/page/placeholder-page';
import { copy } from '#source/copy';

test('shows the name of the site and keeps search engines away', () => {
  const page = placeholderPageHtml();
  expect(page).toMatch(/^<!doctype html><html lang="pt-BR">/iu);
  expect(page).toContain(`<h1>${copy.text.siteName}</h1>`);
  expect(page).toContain(`<p>${copy.text.pageInPreparation}</p>`);
  expect(page).toContain('<meta content="noindex, nofollow" name="robots"/>');
});
