import { expect, test } from 'vitest';
import { isEncrypted, productionProblems, siteProblems } from '#source/checks/site-rules';
import { placeholderPage } from '#source/client/placeholder-page';

const encryptedContent = Buffer.from('\0GITCRYPT\0secret', 'latin1');
const closedFiles = [
  { content: Buffer.from('/*\n  X-Robots-Tag: noindex, nofollow\n'), path: '_headers' },
  { content: Buffer.from(placeholderPage()), path: 'index.html' },
  { content: Buffer.from('User-agent: *\nDisallow: /\n'), path: 'robots.txt' },
];

test('accepts a site that every search engine has to leave alone', () => {
  expect(siteProblems(closedFiles)).toStrictEqual([]);
});

test('reports each file that stops telling search engines to stay away', () => {
  const openFiles = closedFiles.map(({ path }) => ({ content: Buffer.from('open'), path }));
  expect(siteProblems(openFiles)).toHaveLength(closedFiles.length);
  expect(siteProblems([])).toStrictEqual([
    '_headers is missing',
    'index.html is missing',
    'robots.txt is missing',
  ]);
});

test('reports a file that is still encrypted, once', () => {
  const files = [
    ...closedFiles.filter(({ path }) => path !== 'index.html'),
    { content: encryptedContent, path: 'index.html' },
  ];
  expect(isEncrypted(encryptedContent)).toBe(true);
  expect(siteProblems(files)).toStrictEqual([
    'index.html is still encrypted, open it with the git-crypt key before the build',
  ]);
});

test('refuses the placeholder page only on the production branch', () => {
  expect(productionProblems(false, 'main')).toHaveLength(1);
  expect(productionProblems(true, 'main')).toStrictEqual([]);
  expect(productionProblems(false, 'feature')).toStrictEqual([]);
  expect(productionProblems(false, null)).toStrictEqual([]);
});
