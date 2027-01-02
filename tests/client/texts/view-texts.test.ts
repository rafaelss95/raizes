import { expect, test } from 'vitest';
import { viewCopy } from '#source/client/texts/view-texts';

const GREAT_GREAT_GRANDPARENTS = 4;

test('names a generation with its number', () => {
  expect(viewCopy.elderGeneration(1)).toStrictEqual({ heading: 'Geração dos pais', link: 'Pais' });
  expect(viewCopy.elderGeneration(GREAT_GREAT_GRANDPARENTS)).toStrictEqual({
    heading: 'Geração dos trisavós (3ºs)',
    link: 'Trisavós (3ºs)',
  });
  expect(viewCopy.descendantGeneration(GREAT_GREAT_GRANDPARENTS).link).toBe('Trinetos (3ºs)');
});
