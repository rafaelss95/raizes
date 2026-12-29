import { expect, test } from 'vitest';
import { factDateText, withoutYearText } from '#source/client/texts/timeline-texts';

test('writes the first day of the month as an ordinal', () => {
  expect(factDateText(1, 1)).toBe('1º de janeiro');
  expect(factDateText(0, 1)).toBe('Janeiro');
});

test('agrees with the number of people', () => {
  expect(withoutYearText(1)).toMatch(/^1 pessoa ainda está/u);
  expect(withoutYearText(0)).toMatch(/^0 pessoas ainda estão/u);
});
