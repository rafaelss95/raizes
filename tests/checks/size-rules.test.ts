import { randomBytes } from 'node:crypto';
import { expect, test } from 'vitest';
import { sizeProblems } from '#source/checks/size-rules';

const HEAVY_IN_BYTES = 300_000;
const smallFiles = [
  { content: Buffer.from('page'), path: 'assets/main-one.js' },
  { content: Buffer.from('style'), path: 'assets/main-one.css' },
  { content: Buffer.from('book'), path: 'assets/book-pages-one.js' },
] as const;

test('accepts a page within its limits', () => {
  expect(sizeProblems(smallFiles)).toStrictEqual([]);
});

test('reports each file that got too heavy', () => {
  const heavyFiles = smallFiles.map(({ path }) => ({ content: randomBytes(HEAVY_IN_BYTES), path }));
  expect(sizeProblems(heavyFiles)).toHaveLength(smallFiles.length);
  expect(sizeProblems(heavyFiles).join('\n')).toContain('over its limit of 240 KB');
});

test('reports a file that left the build', () => {
  expect(sizeProblems([])).toHaveLength(smallFiles.length);
});
