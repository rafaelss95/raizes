import { expect, test } from 'vitest';
import { leafTiles, mergedLeaves } from '#source/client/tree/leaf-merging';
import { placeAt } from '#tests/client/scenes/fakes/place';

const spray = {
  angle: 0,
  inks: ['red', 'red', 'red'],
  length: 40,
  seed: 'one',
  ...placeAt(10, 10),
};

test('draws the leaves of the same place and ink in one path', () => {
  const sprays = [spray, { ...spray, seed: 'two' }];
  expect(leafTiles(sprays).map(({ look }) => look.sprays)).toStrictEqual([sprays]);
  const { leaves, stems } = mergedLeaves(sprays);
  expect(leaves.map(({ ink }) => ink)).toStrictEqual(['red']);
  expect(stems).toContain('M 10.0 10.0');
});

test('keeps leaves that are far apart in parts of their own', () =>
  expect(leafTiles([spray, { ...spray, ...placeAt(900, 10) }])).toHaveLength(2));

test('draws nothing without leaves', () => expect(leafTiles([])).toStrictEqual([]));
