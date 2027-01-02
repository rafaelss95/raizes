import { beforeEach, expect, test } from 'vitest';
import { loadStartPerson } from '#source/client/app/start-person';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import {
  absencePath,
  absentGenerations,
  canBeAbsent,
} from '#source/client/scenes/absence/absent-family';
import { familyWithPerson } from '#tests/support/scene-family';
import { writtenFamily } from '#tests/support/written-family';

function idsOf(id: string): ReadonlyArray<ReadonlyArray<string>> {
  return absentGenerations(id).map((people) => people.map((person) => person.id));
}

beforeEach(() => {
  setFamily(writtenFamily());
  loadStartPerson('family.example.test');
});

test('gathers by generation everyone who would not exist', () => {
  const [first, children = [], grandchildren = []] = idsOf('grandfather');
  expect(first).toStrictEqual(['grandfather']);
  expect(children).toContain('father');
  expect(grandchildren).toContain('child');
});

test('goes from the viewer up to the person, or nowhere', () => {
  setViewer('child');
  expect(absencePath('grandfather')).toStrictEqual(['child', 'father', 'grandfather']);
  setViewer('mother');
  expect(absencePath('grandfather')).toStrictEqual([]);
});

test('asks only about someone deceased who has children', () => {
  expect(canBeAbsent('grandfather')).toBe(true);
  expect(canBeAbsent('child')).toBe(false);
  setFamily(familyWithPerson('grandfather', { isDeceased: false }));
  expect(canBeAbsent('grandfather')).toBe(false);
});
