import { expect, test } from 'vitest';
import { speedReport } from '#source/checks/speed-rules';

const fast = { drag: 20, open: 900, parts: 19, pinch: 30, theme: 200 };
const slow = { drag: 126, open: 9000, parts: 47, pinch: 142, theme: 2825 };

test('writes each measure beside its limit', () => {
  const { lines, problems } = speedReport([fast]);
  expect(lines).toContain('A frame while the open tree is dragged: 20 ms, limit 90 ms');
  expect(problems).toStrictEqual([]);
});

test('reports each measure over its limit', () => {
  expect(speedReport([slow]).problems).toHaveLength(Object.keys(slow).length);
});

test('looks at the best round, because the machine can be busy in another', () => {
  expect(speedReport([slow, fast]).problems).toStrictEqual([]);
});
