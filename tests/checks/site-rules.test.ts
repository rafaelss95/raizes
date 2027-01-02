import { expect, test } from 'vitest';
import { placeholderProblems } from '#source/checks/site-rules';

test('refuses the placeholder page unless the build says it is never deployed', () => {
  expect(placeholderProblems(false, false)).toHaveLength(1);
  expect(placeholderProblems(false, true)).toStrictEqual([]);
  expect(placeholderProblems(true, false)).toStrictEqual([]);
});
