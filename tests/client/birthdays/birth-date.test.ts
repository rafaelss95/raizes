import { expect, test } from 'vitest';
import { DateField, birthDateProblem, writtenDate } from '#source/client/birthdays/birth-date';

const TODAY = new Date('2026-06-10T00:00');

test.each([
  ['', '2', '', DateField.DAY],
  ['32', '1', '', DateField.DAY],
  ['1', '13', '', DateField.MONTH],
  ['1', '1', '60', DateField.YEAR],
  ['1', '1', '1899', DateField.YEAR],
  ['1', '1', '2027', DateField.YEAR],
  ['30', '2', '', DateField.DAY],
  ['29', '2', '2025', DateField.DAY],
  ['11', '6', '2026', DateField.YEAR],
])('%s/%s/%s has a problem in the %s', (day, month, year, field) => {
  expect(birthDateProblem({ day, month, year }, TODAY)?.field).toBe(field);
});

test.each([
  ['29', '2', ''],
  ['29', '2', '2024'],
  ['10', '6', '2026'],
])('%s/%s/%s is accepted', (day, month, year) => {
  expect(birthDateProblem({ day, month, year }, TODAY)).toBeNull();
});

test('writes the date with two digits and the year only when told', () => {
  expect(writtenDate({ day: '3', month: '4', year: '' })).toBe('03/04');
  expect(writtenDate({ day: '3', month: '4', year: '1960' })).toBe('03/04/1960');
});
