import { expect, test } from 'vitest';
import { takenContents } from '#source/client/tree/later-contents';
import { mergedLeavesHtml } from '#source/client/tree/leaf-merging';
import { placeAt } from '#tests/client/scenes/fakes/place';

const PATH_PATTERN = /<path /gu;
const TILE_PATTERN = /<g /gu;
const spray = {
  angle: 0,
  inks: ['red', 'red', 'red'],
  length: 40,
  seed: 'one',
  ...placeAt(10, 10),
};

test('draws the leaves of the same place and ink in one path', () => {
  const html = mergedLeavesHtml([spray, { ...spray, seed: 'two' }], 'brown');
  expect(html.match(TILE_PATTERN)).toHaveLength(1);
  const contents = takenContents('leaves:0 0');
  expect(contents?.match(PATH_PATTERN)).toHaveLength(3);
  expect(contents).toContain('stroke="brown"');
});

test('keeps leaves that are far apart in parts of their own', () => {
  const html = mergedLeavesHtml([spray, { ...spray, ...placeAt(900, 10) }], 'brown');
  expect(html.match(TILE_PATTERN)).toHaveLength(2);
});

test('draws nothing without leaves', () => expect(mergedLeavesHtml([], 'brown')).toBe(''));
