import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { pathsFrom, provenPath } from '#source/client/family/proven-path';
import { familyWith } from '#tests/support/linked-family';
import { familyOfCousins, familyWithUnevenLines } from '#tests/support/shared-ancestors';

const LINE_LENGTH = 45_000;
const proven = { proof: Proof.ORIGINAL };

beforeEach(() => setFamily(familyWith({})));

test('climbs to an ancestor and goes down to a relative', () => {
  expect(provenPath('child', 'grandfather')).toStrictEqual([
    { childId: 'child', parentId: 'father' },
    { childId: 'father', parentId: 'grandfather' },
  ]);
  expect(provenPath('child', 'half')).toStrictEqual([
    { childId: 'child', parentId: 'father' },
    { childId: 'half', parentId: 'father' },
  ]);
  expect(provenPath('child', 'child')).toStrictEqual([]);
});

test('finds no path to who is not a blood relative', () =>
  expect(provenPath('child', 'companion')).toBeNull());

test('takes the best proven of two paths, even when it is the longer one', () => {
  const uneven = familyWithUnevenLines();
  setFamily(uneven);
  expect(provenPath('child', 'elder')?.map(({ childId }) => childId)).toStrictEqual([
    'child',
    'father',
  ]);
  const longer = new Map<string, Partial<Person>>([
    ['father', { proof: Proof.PROBABLE }],
    ['child', proven],
    ['mother', proven],
    ['second-brother', proven],
  ]);
  const people = uneven.people.map((person) => ({ ...person, ...longer.get(person.id) }));
  setFamily({ ...uneven, people });
  expect(provenPath('child', 'elder')?.map(({ childId }) => childId)).toStrictEqual([
    'child',
    'mother',
    'second-brother',
  ]);
});

test('counts for a guest only the links the guest can see', () => {
  const uneven = familyWithUnevenLines();
  const people = uneven.people.map((person) => ({
    ...person,
    ...proven,
    isDeceased: person.id === 'father',
  }));
  setFamily({ ...uneven, isGuest: true, people });
  expect(provenPath('child', 'elder')?.map(({ childId }) => childId)).toStrictEqual([
    'child',
    'mother',
    'second-brother',
  ]);
});

test('joins cousins at the ancestor they share', () => {
  setFamily(familyOfCousins());
  expect(provenPath('first-brother', 'third-brother')).toStrictEqual([
    { childId: 'first-brother', parentId: 'elder' },
    { childId: 'third-brother', parentId: 'elder' },
  ]);
});

test('climbs from each person once, however many relatives ask', () =>
  expect(pathsFrom('child')).toBe(pathsFrom('child')));

test('climbs a very long line without copying the path at each step', () => {
  const model = personOf('companion');
  const ancestors = Array.from({ length: LINE_LENGTH }, (_ancestor, index) => ({
    ...model,
    father: `line-${String(index + 1)}`,
    id: `line-${String(index)}`,
  }));
  setFamily({ ...familyWith({}), people: ancestors });
  const path = provenPath('line-0', `line-${String(LINE_LENGTH - 1)}`);
  expect(path).toHaveLength(LINE_LENGTH - 1);
});
