import { beforeEach, expect, test } from 'vitest';
import {
  allCouples,
  childrenOfCouple,
  coupleIn,
  couplesOf,
  parentsOf,
} from '#source/client/family/couples';
import { setFamily } from '#source/client/family/family-store';
import { idsInBirthOrder } from '#source/client/family/relatives';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

beforeEach(() => setFamily(sceneFamily));

test('lists each couple once, with or without children', () =>
  expect(allCouples().map(({ value }) => value)).toStrictEqual([
    'father,mother',
    'father,stepmother',
    'grandfather,grandmother',
    'companion,aunt',
  ]));

test('gives each couple only the children of both', () => {
  const children = couplesOf('father').map((couple) => childrenOfCouple(couple));
  expect(children).toStrictEqual([['child'], ['half']]);
});

test.each([
  ['father', 'father,mother'],
  ['father,stepmother', 'father,stepmother'],
  ['stepmother,father', 'father,stepmother'],
  ['child', 'father,mother'],
])('finds the couple of %s', (value, couple) => expect(coupleIn(value)?.value).toBe(couple));

test.each(['stranger', 'father,aunt', 'father,father', 'father,none'])(
  'finds no couple for %s',
  (value) => expect(coupleIn(value)).toBeNull(),
);

test('keeps a parent whose partner is unknown', () => {
  setFamily(familyWithPerson('child', { mother: 'unknown' }));
  const couple = { ids: ['father'], value: 'father,none' };
  expect(parentsOf('child')).toStrictEqual(couple);
  expect(coupleIn('father,none')).toStrictEqual(couple);
  expect(childrenOfCouple(couple)).toStrictEqual(['child']);
});

test('puts the oldest first and whoever has no date at the end', () => {
  const births = new Map([
    ['aunt', { baptism: '05/05/1950' }],
    ['child', { birth: '02/03/2001' }],
    ['grandfather', { birth: '01/02/1930' }],
  ]);
  const people = sampleFamily.people.map((person) => ({ ...person, ...births.get(person.id) }));
  setFamily({ ...sampleFamily, people });
  const ordered = idsInBirthOrder(['half', 'child', 'grandfather', 'aunt']);
  expect(ordered).toStrictEqual(['grandfather', 'aunt', 'child', 'half']);
});
