import { expect, test } from 'vitest';
import { digitPatternProblems } from '#source/checks/digit-pattern-rules';
import { scriptFiles } from '#tests/support/script-files';

const FILE_PATH = 'dates.ts';
const DIGIT = String.raw`\d`;

test('writes the digits of every pattern of the site in the same way', () =>
  expect(digitPatternProblems(scriptFiles())).toStrictEqual([]));

test.each([
  `/${DIGIT}${DIGIT}/u`,
  `/${DIGIT}${DIGIT}?/u`,
  `/${DIGIT}{2}-${DIGIT}${DIGIT}/u`,
  `'\\${DIGIT}\\${DIGIT}'`,
])('refuses the repeated digits of %s', (text) =>
  expect(digitPatternProblems([{ path: FILE_PATH, text }])).toStrictEqual([
    'dates.ts counts digits by repeating their sign, use a count',
  ]),
);

test.each(['/[0-9]/u', '/[^a-z0-9]+/u', '/[A-Za-z0-9_-]{1,40}/u'])(
  'refuses the range of digits of %s',
  (text) =>
    expect(digitPatternProblems([{ path: FILE_PATH, text }])).toStrictEqual([
      'dates.ts writes the digits as a range, use their sign',
    ]),
);

test.each([`/${DIGIT}{1,2}:${DIGIT}{2} ${DIGIT}/u`, `/[${DIGIT}a-f-]/u`, "['M12 10-9 0z']"])(
  'takes %s',
  (text) => expect(digitPatternProblems([{ path: FILE_PATH, text }])).toStrictEqual([]),
);
