import { expect, test } from 'vitest';
import { iconProblems } from '#source/checks/icon-rules';

const markup = [
  {
    content: Buffer.from(
      '<button class="opener wide" type="button"><svg></svg>Open</button><a class="plain">Read</a>',
    ),
    path: 'page.html',
  },
];

function problemsOf(style: string): ReadonlyArray<string> {
  return iconProblems(markup, [{ content: Buffer.from(style), path: 'page.css' }]);
}

test.each([
  '.list .opener {\n  align-items: end;\n}',
  '.wide:hover {\n  display: block;\n}',
  '.other,\n.opener {\n  display: inline-block;\n}',
])('refuses a rule that takes an icon off the center of its text: %s', (style) => {
  expect(problemsOf(style)).toHaveLength(1);
});

test.each([
  '.opener svg {\n  vertical-align: middle;\n}',
  '.opener > svg {\n  margin-top: 0.125rem;\n}',
  '.admin-lock {\n  translate: 0 -1px;\n}',
])('refuses a rule that moves an icon: %s', (style) => {
  expect(problemsOf(style)).toHaveLength(1);
});

test.each([
  '.opener {\n  align-items: center;\n  display: flex;\n}',
  '.plain {\n  display: block;\n}',
  '.world svg {\n  position: absolute;\n  top: 0;\n}',
  '.edit .admin-lock {\n  position: absolute;\n  top: -0.25rem;\n}',
  '/* .opener { display: block; } */',
])('accepts a rule that keeps icons in the center: %s', (style) => {
  expect(problemsOf(style)).toStrictEqual([]);
});
