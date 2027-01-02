import { expect, test } from 'vitest';
import { drawingProblems } from '#source/checks/drawing-rules';
import { scriptFiles } from '#tests/support/script-files';

const LOCK = 'M7 10V7a4 4 0 0 1 9 0v3';
const lock = { path: 'lock.tsx', text: `<path d="${LOCK}" />` };

test('keeps every drawing of the site in one file', () =>
  expect(drawingProblems(scriptFiles())).toStrictEqual([]));

test.each([`<path d="${LOCK}" />`, `const LOCK_PATH = '${LOCK}';`])(
  'refuses "%s" beside the same drawing in another file',
  (text) =>
    expect(drawingProblems([lock, { path: 'card.tsx', text }])).toStrictEqual([
      `card.tsx repeats the drawing ${LOCK} of lock.tsx`,
    ]),
);

test('takes another drawing, and a plain line', () =>
  expect(
    drawingProblems([
      lock,
      { path: 'card.tsx', text: `<path d="M4 12h16" /><path d="M5 9l7 7 7-7" />` },
    ]),
  ).toStrictEqual([]));
