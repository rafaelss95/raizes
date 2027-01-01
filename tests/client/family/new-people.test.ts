import { expect, test } from 'vitest';
import {
  isNewPerson,
  keepNewPeople,
  shownNewPeople,
  refreshNewPeople,
} from '#source/client/family/new-people';

test('keeps who was seen in the filter until it is chosen again', () => {
  keepNewPeople(new Set());
  refreshNewPeople();
  expect(keepNewPeople(new Set(['aunt', 'child']))).toBe(true);
  expect(keepNewPeople(new Set(['child']))).toBe(false);
  expect(isNewPerson('aunt')).toBe(true);
  refreshNewPeople();
  expect(isNewPerson('aunt')).toBe(false);
  expect([...shownNewPeople()]).toStrictEqual(['child']);
});
