import { expect, test } from 'vitest';
import { layerProblems } from '#source/checks/layer-rules';
import { scriptFiles } from '#tests/support/script-files';

function problemsOf(layer: string, name: string): ReadonlyArray<string> {
  return layerProblems({
    path: `source/${layer}/lake.ts`,
    text: `import { lake } from '${name}';`,
  });
}

test('keeps every layer inside its limits', () =>
  expect(scriptFiles().flatMap((file) => layerProblems(file))).toStrictEqual([]));

test.each([
  ['domain', '#source/client/app/store'],
  ['domain', 'react'],
  ['contract', '#source/client/app/store'],
  ['application', '#source/adapters/lake'],
  ['adapters', '#source/infrastructure/worker'],
  ['client', 'node:fs'],
])('refuses in the %s layer an import of "%s"', (layer, name) =>
  expect(problemsOf(layer, name)).toHaveLength(1),
);

test.each([
  ['domain', '#source/domain/river'],
  ['domain', '@rafaelss95/toolkit/parsed-date'],
  ['contract', 'valibot'],
  ['client', '#source/domain/river'],
  ['client', 'motion/react'],
  ['drive-copy', 'node:crypto'],
])('takes in the %s layer an import of "%s"', (layer, name) =>
  expect(problemsOf(layer, name)).toStrictEqual([]),
);
