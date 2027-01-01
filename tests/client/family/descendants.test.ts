import { beforeEach, expect, test } from 'vitest';
import type { Descendant } from '#source/client/family/descendants';
import type { Person } from '#source/client/family/family-types';
import { descendantCount, descendantsOf, DescentState } from '#source/client/family/descendants';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const DESCENDANT_COUNT = 3;

function descendantsIn(rootIds: ReadonlyArray<string>): ReadonlyArray<ReadonlyArray<Descendant>> {
  return descendantsOf(rootIds).map(({ families }) => families.flatMap(({ children }) => children));
}

function numbersIn(rootIds: ReadonlyArray<string>): ReadonlyArray<ReadonlyArray<string>> {
  return descendantsIn(rootIds).map((people) => people.map(({ id, number }) => `${number} ${id}`));
}

beforeEach(() => {
  setFamily(sceneFamily);
});

test('numbers each generation by the path from the first person', () => {
  expect(numbersIn(['grandfather'])).toStrictEqual([['1.1 father'], ['1.1.1 child', '1.1.2 half']]);
  expect(descendantCount(descendantsOf(['grandfather']))).toBe(DESCENDANT_COUNT);
});

test('keeps only the children of the two when it starts from a couple', () => {
  expect(numbersIn(['father', 'stepmother'])).toStrictEqual([['1.1 half']]);
});

test('separates the children by the other parent', () => {
  const [generation] = descendantsOf(['father']);
  expect(generation?.families.map(({ otherId }) => otherId)).toStrictEqual([
    'mother',
    'stepmother',
  ]);
});

test('finds no generation for who has no children', () => {
  expect(descendantsOf(['child'])).toStrictEqual([]);
});

test('marks a probable link and everyone after it', () => {
  setFamily(familyWithPerson('father', { proof: Proof.PROBABLE }));
  const states = descendantsIn(['grandfather']).map((people) => people.map(({ state }) => state));
  expect(states).toStrictEqual([
    [DescentState.PROBABLE],
    [DescentState.AFTER_PROBABLE, DescentState.AFTER_PROBABLE],
  ]);
});

test('counts once who descends by two paths, and points to the first number', () => {
  const changes: Readonly<Record<string, Partial<Person>>> = {
    aunt: { father: 'child', id: 'baby', mother: 'half' },
    child: { children: ['baby'] },
    half: { children: ['baby'] },
  };
  const people = sceneFamily.people.map((person) =>
    Object.assign(structuredClone(person), changes[person.id]),
  );
  setFamily({ ...sceneFamily, people });
  const last = descendantsIn(['father']).at(-1);
  expect(last?.map(({ firstNumber }) => firstNumber)).toStrictEqual([null, '1.1.1']);
  expect(descendantCount(descendantsOf(['father']))).toBe(DESCENDANT_COUNT);
});
