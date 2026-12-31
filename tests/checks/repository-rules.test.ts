import { expect, test } from 'vitest';
import {
  curlyQuoteProblems,
  emDashProblems,
  plainPaths,
  secretFileProblems,
} from '#source/checks/repository-rules';

const CURLY_QUOTE_CODE_POINT = 8220;
const CURLY_QUOTE = String.fromCodePoint(CURLY_QUOTE_CODE_POINT);
const EM_DASH_CODE_POINT = 0x20_14;
const EM_DASH = String.fromCodePoint(EM_DASH_CODE_POINT);

test('reports the line of an em dash in a text file and skips a binary one', () => {
  const files = [
    { content: Buffer.from(`first\nsecond ${EM_DASH} third\n`), path: 'README.md' },
    { content: Buffer.from(`\0${EM_DASH}`), path: 'picture.png' },
    { content: Buffer.from('plain\n'), path: 'plain.txt' },
  ];
  expect(emDashProblems(files)).toStrictEqual([
    'README.md:2 uses an em dash, write two sentences or a comma',
  ]);
});

test('reports the line of a curly quote', () => {
  const files = [{ content: Buffer.from(`plain "text"\n${CURLY_QUOTE}text`), path: 'copy.ts' }];
  expect(curlyQuoteProblems(files)).toStrictEqual([
    'copy.ts:2 uses a curly quote, write a straight one',
  ]);
});

test('reports a key or an environment file by its name or its content', () => {
  const paths = ['.dev.vars', '.env', '.env.production', 'folder/git-crypt.key', 'key.b64.txt'];
  const files = [
    ...paths.map((path) => ({ content: Buffer.from('value'), path })),
    { content: Buffer.from('\0GITCRYPTKEY\0', 'latin1'), path: 'notes.bin' },
    { content: Buffer.from('text'), path: 'source/environment.ts' },
  ];
  expect(secretFileProblems(files).map((problem) => problem.split(' ').at(0))).toStrictEqual([
    '.dev.vars',
    '.env',
    '.env.production',
    'folder/git-crypt.key',
    'notes.bin',
  ]);
});

test('leaves out the paths that git-crypt protects', () => {
  const attributes = [
    ['README.md', 'filter', 'unspecified'],
    ['data/tree.ged', 'filter', 'git-crypt'],
    ['source/copy.ts', 'filter', 'unspecified'],
  ];
  expect(plainPaths(`${attributes.flat().join('\0')}\0`)).toStrictEqual([
    'README.md',
    'source/copy.ts',
  ]);
});
