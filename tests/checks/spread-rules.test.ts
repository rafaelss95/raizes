import { expect, test } from 'vitest';
import { spreadProblems } from '#source/checks/spread-rules';
import { scriptFiles } from '#tests/support/script-files';

const DESIGN_SYSTEM = 'source/client/design-system/';

function problemsOf(text: string): ReadonlyArray<string> {
  return spreadProblems({ path: 'source/client/lake.ts', text });
}

function spreadsOfSite(): ReadonlyArray<string> {
  return scriptFiles().flatMap((file) =>
    file.path.startsWith('source/') && !file.path.startsWith(DESIGN_SYSTEM)
      ? spreadProblems(file)
      : [],
  );
}

test('never spreads a list into the greatest or least of the site', () =>
  expect(spreadsOfSite()).toStrictEqual([]));

test.each(['Math.max(...years)', 'Math.min(0, ...years.map((year) => year + 1))'])(
  'refuses %s, which stops a phone when the list is long',
  (text) => expect(problemsOf(`const first = ${text};`)).toHaveLength(1),
);

test.each(['Math.max(0, year)', 'Math.min(year, least([...years]))', 'joined(...years)'])(
  'takes %s',
  (text) => expect(problemsOf(`const first = ${text};`)).toStrictEqual([]),
);
