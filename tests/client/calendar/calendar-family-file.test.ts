import { expect, test } from 'vitest';
import { calendarFamilyFile } from '#source/client/calendar/calendar-family-file';
import { familyOrNull } from '#source/client/family/family-file';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

test('keeps the people and leaves out what the calendar never tells', () => {
  const file = calendarFamilyFile(
    familyWithPerson('father', { notes: ['A private note'], sources: ['A private source'] }),
  );
  const family = familyOrNull(file);
  expect(family?.people.map(({ id }) => id)).toStrictEqual(sceneFamily.people.map(({ id }) => id));
  expect(family?.documents).toStrictEqual([]);
  expect(file).not.toContain('A private');
  expect(file).not.toContain('Vigario Sample');
});
