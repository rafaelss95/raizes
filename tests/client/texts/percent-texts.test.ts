import { expect, test } from 'vitest';
import { percentText, shortPercentText } from '#source/client/texts/percent-texts';

const GREAT_GREAT_GRANDPARENTS = 4;
const MANY_PLACES = 512;

test.each([
  { count: 0, text: '0%', total: 2 },
  { count: 12, text: '75%', total: 16 },
  { count: 14, text: '88%', total: 16 },
  { count: 2, text: '100%', total: 2 },
  { count: 511, text: '99%', total: 512 },
  { count: 4, text: 'menos de 1%', total: 2048 },
])('writes $count of $total as $text', ({ count, text, total }) => {
  expect(percentText(count, total)).toBe(text);
});

test('shortens the lowest percentage beside the tree', () => {
  expect(shortPercentText(1, GREAT_GREAT_GRANDPARENTS)).toBe('25%');
  expect(shortPercentText(1, MANY_PLACES)).toBe('<1%');
});
