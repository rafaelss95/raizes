import { expect, test } from 'vitest';
import { storyTextParts } from '#source/client/stories/story-names';

test('links each person once, at the first time the name appears', () => {
  expect(storyTextParts('[[a|Ana]] met [[b|Bia]] and [[a|Ana]] left.')).toStrictEqual([
    { personId: 'a', text: 'Ana' },
    { personId: null, text: ' met ' },
    { personId: 'b', text: 'Bia' },
    { personId: null, text: ' and ' },
    { personId: null, text: 'Ana' },
    { personId: null, text: ' left.' },
  ]);
  expect(storyTextParts('')).toStrictEqual([]);
});
