import { expect, test } from 'vitest';
import { progressTexts } from '#source/client/texts/progress-texts';

const GREAT_GREAT_GRANDPARENTS = 4;
const PAST_THE_LAST_NAME = 12;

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
