import { expect, test } from 'vitest';
import { choicesIn, isChosen } from '#source/client/controls/filter-choices';

const choices = ['first', 'second', 'third'] as const;

test('keeps the known choices in the order of the list', () => {
  expect(choicesIn(['third', 'other', 'first'], choices)).toStrictEqual(['first', 'third']);
});

test('filters nothing when none or all are chosen', () => {
  expect(choicesIn(['other'], choices)).toBeNull();
  expect(choicesIn(choices, choices)).toBeNull();
});

test('tells whether one of the values is chosen', () => {
  expect(isChosen(null, [])).toBe(true);
  expect(isChosen(['first'], ['second', 'first'])).toBe(true);
  expect(isChosen(['first'], ['second'])).toBe(false);
});
