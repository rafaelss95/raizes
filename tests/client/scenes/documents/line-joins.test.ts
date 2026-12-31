import { expect, test } from 'vitest';
import { isJoinedToNext, joinedText } from '#source/client/scenes/documents/line-joins';

const box = [0, 0, 10, 100, 0, 10] as const;

test.each([
  ['compri-', 'mento da ordem', 'compri'],
  ['joined~', 'word', 'joined'],
  ['procedeu-', 'se a leitura', 'procedeu-'],
  ['Santo-', 'Amaro', 'Santo-'],
  ['whole', 'line', 'whole'],
])('joins the line %j to the line %j', (text, next, joined) => {
  expect(joinedText(text, { box, text: next })).toBe(joined);
});

test('keeps the hyphen at the end of the text', () => {
  expect(joinedText('compri-')).toBe('compri-');
  expect(isJoinedToNext({ box, text: 'compri-' })).toBe(true);
  expect(isJoinedToNext({ box, text: 'whole' })).toBe(false);
});
