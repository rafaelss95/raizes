import { expect, test } from 'vitest';
import { nativeTagProblems } from '#source/checks/native-tag-rules';
import knownTags from '#source/checks/native-tags.json' with { type: 'json' };
import { scriptFiles } from '#tests/support/script-files';

const FOLDER = 'source/client/design-system';
const LAKE_PATH = `${FOLDER}/lake.tsx`;

test('keeps every button, field, and text tag in its own component', () =>
  expect(nativeTagProblems(scriptFiles(), knownTags)).toStrictEqual([]));

test.each(['<button />', '<input />', '<textarea></textarea>', '<h2>{name}</h2>', '<p>{name}</p>'])(
  'refuses %s in another component',
  (text) => expect(nativeTagProblems([{ path: LAKE_PATH, text }], {})).toHaveLength(1),
);

test.each([
  { path: `${FOLDER}/button.tsx`, text: '<button />' },
  { path: LAKE_PATH, text: '<div><Button /></div>' },
  { path: 'source/client/features/lake/lake.tsx', text: '<p>{name}</p>' },
])('takes $text in $path', (file) => expect(nativeTagProblems([file], {})).toStrictEqual([]));

test('takes a known tag until the component stops using it', () => {
  const known = { [LAKE_PATH]: ['p'] };
  expect(nativeTagProblems([{ path: LAKE_PATH, text: '<p>{name}</p>' }], known)).toStrictEqual([]);
  expect(nativeTagProblems([{ path: LAKE_PATH, text: '<Text />' }], known)).toHaveLength(1);
});
