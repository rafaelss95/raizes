import { randomBytes } from 'node:crypto';
import { expect, test } from 'vitest';
import { sizeProblems } from '#source/checks/size-rules';

const HEAVY_IN_BYTES = 300_000;
const page = {
  content: Buffer.from(
    '<script src="/assets/main-one.js"></script><link href="/assets/first-screen-one.js">',
  ),
  path: 'index.html',
};
const smallFiles = [
  { content: Buffer.from('start'), path: 'assets/main-one.js' },
  { content: Buffer.from('style'), path: 'assets/main-one.css' },
  { content: Buffer.from('book'), path: 'assets/book-pages-one.js' },
] as const;

test('accepts a page within its limits', () => {
  expect(sizeProblems([page, ...smallFiles])).toStrictEqual([]);
});

test('reports each file that got too heavy', () => {
  const heavyFiles = smallFiles.map(({ path }) => ({ content: randomBytes(HEAVY_IN_BYTES), path }));
  const problems = sizeProblems([page, ...heavyFiles]);
  expect(problems).toHaveLength(smallFiles.length);
  expect(problems.join('\n')).toContain('over its limit of 125 KB');
});

test('counts every script of the first screen, and none of the later ones', () => {
  const heavyScript = randomBytes(HEAVY_IN_BYTES);
  const later = { content: heavyScript, path: 'assets/map-view-one.js' };
  const first = { content: heavyScript, path: 'assets/first-screen-one.js' };
  expect(sizeProblems([page, ...smallFiles, later])).toStrictEqual([]);
  expect(sizeProblems([page, ...smallFiles, first])).toHaveLength(1);
});

test('reports a file that left the build', () => {
  expect(sizeProblems([])).toHaveLength(smallFiles.length);
});
