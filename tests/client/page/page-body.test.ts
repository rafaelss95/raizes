import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { pageBodyHtml } from '#source/client/page/page-body';

const BODY_PATTERN = /<body>\s*\{page\.body\}\s*(?:<script[^>]*>[^<]*<\/script>\s*)+<\/body>/u;
const NAME = 'The "Lago" & others';
const PLACE_PATTERN = /data-element="(?<name>[^"]+)"/gu;
const pageFile = new URL('../../../source/client/index.html', import.meta.url);

test('leaves the whole body to React, and only the scripts to the file of the page', () =>
  expect(readFileSync(pageFile, 'utf8')).toMatch(BODY_PATTERN));

test('names each place of the page once', () => {
  const html = pageBodyHtml({ brandLabel: NAME, updateText: '' });
  const names = Array.from(html.matchAll(PLACE_PATTERN), ({ groups }) => groups?.name);
  expect(new Set(names).size).toBe(names.length);
});

test('escapes the texts of the family', () => {
  const html = pageBodyHtml({ brandLabel: NAME, updateText: '<b>' });
  expect(html).toContain('The &quot;Lago&quot; &amp; others');
  expect(html).not.toContain('<b>');
});
