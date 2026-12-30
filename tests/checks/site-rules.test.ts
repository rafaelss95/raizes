import { expect, test } from 'vitest';
import {
  isEncrypted,
  lockedFileProblems,
  placeholderProblems,
  siteProblems,
} from '#source/checks/site-rules';
import { placeholderPage } from '#source/client/placeholder-page';

const encryptedContent = Buffer.from('\0GITCRYPT\0secret', 'latin1');
const closedFiles = [
  { content: Buffer.from('/*\n  X-Robots-Tag: noindex, nofollow\n'), path: '_headers' },
  { content: Buffer.from(placeholderPage()), path: 'guest/index.html' },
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
    'guest/index.html is missing',
    '_headers is missing',
    'index.html is missing',
    'robots.txt is missing',
  ]);
});

test.each([
  { page: '<meta content="noindex, nofollow" name="robots" />', problemCount: 0 },
  { page: '<meta name="robots"><meta content="noindex, nofollow" name="other">', problemCount: 1 },
])('finds $problemCount problems in $page', ({ page, problemCount }) => {
  const files = [
    ...closedFiles.filter(({ path }) => path !== 'index.html'),
    { content: Buffer.from(page), path: 'index.html' },
  ];
  expect(siteProblems(files)).toHaveLength(problemCount);
});

test('reports a file that is still encrypted and reads nothing from it', () => {
  const files = [
    ...closedFiles.filter(({ path }) => path !== 'index.html'),
    { content: encryptedContent, path: 'index.html' },
  ];
  expect(isEncrypted(encryptedContent)).toBe(true);
  expect(siteProblems(files)).toStrictEqual([]);
  expect(lockedFileProblems(files)).toStrictEqual([
    'index.html is still encrypted, open it with the git-crypt key before the build',
  ]);
});

test('refuses the placeholder page unless the build says it is never deployed', () => {
  expect(placeholderProblems(false, false)).toHaveLength(1);
  expect(placeholderProblems(false, true)).toStrictEqual([]);
  expect(placeholderProblems(true, false)).toStrictEqual([]);
});
