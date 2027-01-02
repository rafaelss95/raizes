import { expect, test } from 'vitest';
import { greatest, least } from '#source/domain/extremes';

const HIGH = 9;
const LONG = 1_000_000;
const LOW = -2;

test('finds the greatest and the least of a list', () => {
  expect(greatest([0, HIGH, LOW])).toBe(HIGH);
  expect(least([0, HIGH, LOW])).toBe(LOW);
});

test('answers as Math.max and Math.min do for an empty list', () => {
  expect(greatest([])).toBe(-Infinity);
  expect(least([])).toBe(Infinity);
});

test('takes a list too long to be spread', () => {
  const numbers = [...Array.from({ length: LONG }).keys()];
  expect(greatest(numbers)).toBe(LONG - 1);
  expect(least(numbers)).toBe(0);
});
