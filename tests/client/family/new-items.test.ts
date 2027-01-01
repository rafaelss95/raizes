import { expect, test } from 'vitest';
import { NewItems } from '#source/client/family/new-items';

test('keeps who was seen in the filter until it is chosen again', () => {
  const people = new NewItems();
  expect(people.keep(new Set(['aunt', 'child']))).toBe(true);
  expect(people.keep(new Set(['child']))).toBe(false);
  expect(people.has('aunt')).toBe(true);
  people.refresh();
  expect(people.has('aunt')).toBe(false);
  expect(people.shown()).toStrictEqual(['child']);
});
