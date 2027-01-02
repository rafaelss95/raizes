import { expect, test } from 'vitest';
import { classNameProblems } from '#source/checks/class-name-rules';
import sharedClasses from '#source/checks/shared-classes.json' with { type: 'json' };
import { styleFiles } from '#tests/support/script-files';

const RIVER = '.river { color: blue; }';
const lake = { path: 'lake.css', text: RIVER };

test('gives no new class the styles of two files', () =>
  expect(classNameProblems(styleFiles(), sharedClasses)).toStrictEqual([]));

test.each([
  '.river:hover { color: red; }',
  '.boat.river { color: red; }',
  '.boat:not(.old, .lit.river) { color: red; }',
  '@media print { .river { color: red; } }',
])('refuses "%s" beside the same class in another file', (text) =>
  expect(classNameProblems([lake, { path: 'boat.css', text }], [])).toStrictEqual([
    '.river has styles in lake.css and boat.css; give each screen its own class',
  ]),
);

test.each(['.boat .river { color: red; }', '.river-bank { color: red; }', '.boat.lit { top: 0; }'])(
  'takes "%s" beside another file',
  (text) => expect(classNameProblems([lake, { path: 'boat.css', text }], [])).toStrictEqual([]),
);

test('lets the list only shrink', () => {
  const files = [lake, { path: 'boat.css', text: RIVER }];
  expect(classNameProblems(files, ['river'])).toStrictEqual([]);
  expect(classNameProblems([lake], ['river'])).toHaveLength(1);
});
