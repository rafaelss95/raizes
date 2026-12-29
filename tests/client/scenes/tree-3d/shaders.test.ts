import { expect, test } from 'vitest';
import { shaders } from '#source/client/scenes/tree-3d/shaders';

const EDGES_PATTERN = /smoothstep\((-?[\d.]+),(-?[\d.]+),/gu;
const sources = Object.values(shaders).flatMap(({ fragment, vertex }) => [fragment, vertex]);

test('gives increasing edges to every smooth step', () => {
  const edges = sources.flatMap((source) =>
    [...source.matchAll(EDGES_PATTERN)].map(([, first, second]) => [Number(first), Number(second)]),
  );
  expect(edges.length).toBeGreaterThan(0);
  expect(edges.filter(([first = 0, second = 0]) => first >= second)).toStrictEqual([]);
});

test('does not raise a negative number to a power', () => {
  expect(sources.filter((source) => source.includes('pow(q-'))).toStrictEqual([]);
});
