import { expect, test } from 'vitest';
import type { FactDate } from '#source/client/family/fact-dates';
import { ageBetween } from '#source/client/family/ages';
import { readFactDate } from '#source/client/family/fact-dates';

function dateOf(text: string): FactDate {
  const date = readFactDate(text);
  if (date == null) {
    throw new TypeError('The text tells no date.');
  }
  return date;
}

test.each([
  { age: 92, birth: '30/11/1933', death: 'Julho de 2026' },
  { age: 93, birth: '30/01/1933', death: 'Julho de 2026' },
  { age: 93, birth: '30/11/1933', death: '30/11/2026' },
  { age: null, birth: '30/07/1933', death: 'Julho de 2026' },
  { age: null, birth: '1933', death: 'Julho de 2026' },
  { age: null, birth: 'Por volta de 1933', death: '30/11/2026' },
])('counts the age from $birth to $death only when it is certain', ({ age, birth, death }) =>
  expect(ageBetween(dateOf(birth), dateOf(death))).toBe(age),
);
