import { expect, test } from 'vitest';
import { contrastProblems } from '#source/checks/contrast-rules';

function problemsIn(content: string): ReadonlyArray<string> {
  return contrastProblems([{ content: Buffer.from(content), path: 'assets/page.css' }]);
}

test('accepts text that reads well in the two themes', () =>
  expect(
    problemsIn(
      ':root{--surface:#fff;--text-quiet:#656d76}.dark{--surface:#171b21;--text-quiet:#8b949e}',
    ),
  ).toStrictEqual([]));

test('refuses a text color that is hard to read in one theme', () =>
  expect(
    problemsIn(':root{--surface:#fff;--text:#000}.dark{--surface:#171b21;--text:#333}'),
  ).toStrictEqual(['The color text is hard to read on the color surface']));

test('refuses a text with the color of a line', () => {
  expect(problemsIn('.note{color:var(--warning)}')).toStrictEqual([
    'A text takes the color warning, which is only for lines and marks',
  ]);
  expect(problemsIn('.note{border-color:var(--warning)}')).toStrictEqual([]);
});
