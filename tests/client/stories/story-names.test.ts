import { expect, test } from 'vitest';
import { storyTextParts } from '#source/client/stories/story-names';

test('links each person once, at the first time the name appears', () => {
  expect(storyTextParts('[[a|Ana]] met [[b|Bia]] and [[a|Ana]] left.')).toStrictEqual([
    { personId: 'a', start: 0, text: 'Ana' },
    { personId: null, start: 3, text: ' met ' },
    { personId: 'b', start: 8, text: 'Bia' },
    { personId: null, start: 11, text: ' and Ana left.' },
  ]);
  expect(storyTextParts('')).toStrictEqual([]);
});
