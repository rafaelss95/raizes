import { expect, test } from 'vitest';
import { nativeTagProblems, finishedNativeFiles } from '#source/checks/native-tag-rules';
import { scriptFiles } from '#tests/support/script-files';

const FOLDER = 'source/client/design-system';

test('keeps every button, field, and text tag in its own component', () => {
  const files = scriptFiles();
  expect(files.flatMap((file) => nativeTagProblems(file))).toStrictEqual([]);
  expect(finishedNativeFiles(files)).toStrictEqual([]);
});

test.each(['<button />', '<input />', '<textarea></textarea>', '<h2>{name}</h2>', '<p>{name}</p>'])(
  'refuses %s in another component',
  (text) => expect(nativeTagProblems({ path: `${FOLDER}/lake.tsx`, text })).toHaveLength(1),
);

test.each([
  { path: `${FOLDER}/button.tsx`, text: '<button />' },
  { path: `${FOLDER}/lake.tsx`, text: '<div><Button /></div>' },
  { path: 'source/client/features/lake/lake.tsx', text: '<p>{name}</p>' },
])('takes $text in $path', (file) => expect(nativeTagProblems(file)).toStrictEqual([]));

test('tells when a listed component has no native tag any more', () =>
  expect(finishedNativeFiles([])).not.toStrictEqual([]));
