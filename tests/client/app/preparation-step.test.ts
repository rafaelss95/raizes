import { expect, test, vi } from 'vitest';
import { preparationSteps } from '#source/client/app/preparation-step';

test('prepares one item in each step, only when the step runs', () => {
  const prepare = vi.fn<(item: string) => void>();
  const [first, second] = preparationSteps(['one', 'two'], prepare);
  expect(prepare).not.toHaveBeenCalled();
  first?.();
  expect(prepare.mock.calls).toStrictEqual([['one']]);
  second?.();
  expect(prepare.mock.calls).toStrictEqual([['one'], ['two']]);
});
