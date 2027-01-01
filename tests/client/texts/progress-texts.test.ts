import { expect, test } from 'vitest';
import { progressTexts } from '#source/client/texts/progress-texts';

const GREAT_GREAT_GRANDPARENTS = 4;
const MANY_PLACES = 512;
const PAST_THE_LAST_NAME = 12;

test.each([
  { count: 0, text: '0%', total: 2 },
  { count: 12, text: '75%', total: 16 },
  { count: 14, text: '88%', total: 16 },
  { count: 2, text: '100%', total: 2 },
  { count: 511, text: '99%', total: 512 },
  { count: 4, text: 'menos de 1%', total: 2048 },
])('writes $count of $total as $text', ({ count, text, total }) => {
  expect(progressTexts.percent(count, total)).toBe(text);
});

test('names a generation past the last one with a word of its own', () => {
  expect(progressTexts.generation(GREAT_GREAT_GRANDPARENTS)).toBe('Trisavós (3ºs)');
  expect(progressTexts.generation(PAST_THE_LAST_NAME)).toBe('Undecavós (11ºs)');
});

test('tells the sides apart only when one is ahead', () => {
  expect(progressTexts.completeSides(1, 1)).toBe('');
  expect(progressTexts.completeSides(GREAT_GREAT_GRANDPARENTS, 0)).toBe(
    'Do lado do pai, até os trisavós. Do lado da mãe, falta desde o começo.',
  );
});

test('shortens the lowest percentage beside the tree', () => {
  expect(progressTexts.shortPercent(1, GREAT_GREAT_GRANDPARENTS)).toBe('25%');
  expect(progressTexts.shortPercent(1, MANY_PLACES)).toBe('<1%');
});
