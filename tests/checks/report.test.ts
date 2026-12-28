import { expect, test, vi } from 'vitest';
import { reportProblems } from '#source/checks/report';

test('writes each problem and fails only when there is one', () => {
  const write = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  expect(reportProblems([])).toBe(0);
  expect(reportProblems(['first', 'second'])).toBe(1);
  expect(write.mock.calls).toStrictEqual([['first\n'], ['second\n']]);
  write.mockRestore();
});
