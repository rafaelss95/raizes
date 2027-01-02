import { expect, test } from 'vitest';
import { handmadeMarkupCount, handmadeMarkupProblems } from '#source/checks/handmade-markup-rules';
import { scriptFiles } from '#tests/support/script-files';

const NAME_MARK = ['$', '{name}'].join('');
const PATH = 'source/client/lake/lake.ts';

test('draws nothing new by hand in the site', () =>
  expect(handmadeMarkupProblems(scriptFiles())).toStrictEqual([]));

test.each([
  { count: 1, text: 'lake.innerHTML = "";' },
  { count: 1, text: 'document.createElement("div");' },
  { count: 1, text: 'lake.insertAdjacentHTML("beforeend", text);' },
  { count: 1, text: `const lake = \`<b>${NAME_MARK}\`;` },
  { count: 2, text: `const lake = \`<b>${NAME_MARK}</b>\`;` },
  { count: 1, text: 'const lake = \'<path d="M0 0"/>\';' },
  { count: 0, text: 'const lake = new RegExp(`^(?<name>.+)`, "u");' },
  { count: 0, text: 'lake.replace(PATTERN, "/$<name>");' },
  { count: 0, text: 'document.createElement("canvas");' },
  { count: 0, text: 'const isSmall = lake < river;' },
  { count: 0, text: 'createElement("p", {}, name);' },
])('counts $count in "$text"', ({ count, text }) =>
  expect(handmadeMarkupCount({ path: PATH, text })).toBe(count),
);

test('refuses markup written by hand in the site and leaves the server out', () => {
  const text = 'lake.innerHTML = river.innerHTML;';
  expect(handmadeMarkupProblems([{ path: PATH, text }])).toHaveLength(1);
  expect(handmadeMarkupProblems([{ path: 'source/infrastructure/lake.ts', text }])).toStrictEqual(
    [],
  );
});
