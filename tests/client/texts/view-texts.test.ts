import { expect, test } from 'vitest';
import { viewCopy } from '#source/client/texts/view-texts';

const LAST_NAMED = 11;
const FAR = 25;

test('names every generation, however far it is', () => {
  expect(viewCopy.elderGeneration(LAST_NAMED + 1).link).toBe('11ºs avós');
  expect(viewCopy.elderGeneration(FAR).heading).toBe('Geração dos 24ºs avós');
  expect(viewCopy.descendantGeneration(LAST_NAMED + 1).link).toBe('11ºs netos');
  expect(viewCopy.descendantGeneration(FAR).heading).toBe('Geração dos 24ºs netos');
});
