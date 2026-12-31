import { expect, test } from 'vitest';
import { ancestorProofTexts } from '#source/client/texts/ancestor-proof-texts';

const GREAT_GREAT_GRANDPARENTS = 4;
const PAST_THE_LAST_NAME = 12;

test.each([
  { count: 0, text: '0%', total: 2 },
  { count: 12, text: '75%', total: 16 },
  { count: 14, text: '88%', total: 16 },
  { count: 2, text: '100%', total: 2 },
  { count: 511, text: '99%', total: 512 },
  { count: 4, text: 'menos de 1%', total: 2048 },
])('writes $count of $total as $text', ({ count, text, total }) => {
  expect(ancestorProofTexts.percent(count, total)).toBe(text);
});

test('names a generation past the last one with a word of its own', () => {
  expect(ancestorProofTexts.generation(GREAT_GREAT_GRANDPARENTS)).toBe('Trisavós (3ºs)');
  expect(ancestorProofTexts.generation(PAST_THE_LAST_NAME)).toBe('Undecavós (11ºs)');
});

test('tells the sides apart only when one is ahead', () => {
  expect(ancestorProofTexts.completeSides(1, 1)).toBe('');
  expect(ancestorProofTexts.completeSides(GREAT_GREAT_GRANDPARENTS, 0)).toBe(
    'Do lado do pai, até os trisavós. Do lado da mãe, falta desde o começo.',
  );
});
