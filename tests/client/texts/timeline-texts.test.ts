import { expect, test } from 'vitest';
import { diedText, factDateText, withoutYearText } from '#source/client/texts/timeline-texts';

const ADULT_AGE = 30;

test('writes the first day of the month as an ordinal', () => {
  expect(factDateText(1, 1)).toBe('1º de janeiro');
  expect(factDateText(0, 1)).toBe('Janeiro');
});

test('agrees with the number of people', () => {
  expect(withoutYearText(1)).toMatch(/^1 pessoa ainda está/u);
  expect(withoutYearText(0)).toMatch(/^0 pessoas ainda estão/u);
});

test.each([
  [null, 'faleceu'],
  [1, 'faleceu, com 1 ano'],
  [ADULT_AGE, 'faleceu, aos 30 anos'],
])('tells a death at the age of %s', (age, text) => {
  expect(diedText(age)).toBe(text);
});
