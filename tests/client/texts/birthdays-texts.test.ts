import { expect, test } from 'vitest';
import {
  birthdayMessageText,
  birthdaysCopy,
  timeUntilTexts,
  turningAgeText,
} from '#source/client/texts/birthdays-texts';

const ADULT_AGE = 30;

test('says how long until a birthday', () => {
  expect(timeUntilTexts(1, 1)).toStrictEqual(['em 1 mês', 'e 1 dia']);
  expect(timeUntilTexts(0, 1)).toStrictEqual(['em 1 dia']);
});

test('says when the year was not told', () => {
  expect(birthdayMessageText('03/04', false)).not.toBe(birthdayMessageText('03/04', true));
  expect(birthdaysCopy.senderMissing).not.toBe('');
});

test.each([
  [1, 'faz 1 ano'],
  [ADULT_AGE, 'faz 30 anos'],
])('agrees with the age of %i', (age, text) => {
  expect(turningAgeText(age)).toBe(text);
});
