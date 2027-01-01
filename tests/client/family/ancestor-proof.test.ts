import { beforeEach, expect, test } from 'vitest';
import type { PlaceCounts } from '#source/client/family/ancestor-proof';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { ancestorProof, firstIncomplete } from '#source/client/family/ancestor-proof';
import { setFamily } from '#source/client/family/family-store';
import { FamilySide, Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

const EVERY_KNOWN_COUNT = 3;
const PAIR_COUNT = 2;
const proven = { proof: Proof.ORIGINAL };
const nothing: PlaceCounts = {
  document: 0,
  family: 0,
  probable: 0,
  reserved: 0,
  total: 2,
  unknown: 2,
  veryProbable: 0,
};

function showFamily(changes: Readonly<Record<string, Partial<Person>>> = {}): void {
  setFamily(familyWith({ child: proven, father: proven, ...changes }));
}

beforeEach(() => {
  viewState.rootId = 'child';
  showFamily();
});

test('counts every place of a generation, on each side', () => {
  const [parents, grandparents, ...others] = ancestorProof().generations;
  expect(parents?.all).toStrictEqual({ ...nothing, document: 2, unknown: 0 });
  expect(grandparents?.all).toStrictEqual({ ...nothing, document: 2, total: 4 });
  expect(grandparents?.father).toStrictEqual({ ...nothing, document: 2, unknown: 0 });
  expect(grandparents?.mother).toStrictEqual(nothing);
  expect(others).toHaveLength(0);
});

test('keeps apart what the family tells and what is probable', () => {
  showFamily({ child: { proof: Proof.FAMILY } });
  expect(ancestorProof().generations.map(({ all }) => all.family)).toStrictEqual([
    PAIR_COUNT,
    PAIR_COUNT,
  ]);
  showFamily({ child: { familyParent: 'mother', proof: Proof.PROBABLE } });
  const [parents, grandparents] = ancestorProof().generations;
  expect(parents?.father.probable).toBe(1);
  expect(parents?.mother.family).toBe(1);
  expect(grandparents?.father.probable).toBe(PAIR_COUNT);
});

test('stops each line at the first parent to find or to prove', () => {
  expect(ancestorProof().stops.map(({ distance, personId }) => [distance, personId])).toStrictEqual(
    [
      [1, 'mother'],
      [PAIR_COUNT, 'grandfather'],
      [PAIR_COUNT, 'grandmother'],
    ],
  );
  showFamily({ child: { proof: Proof.PROBABLE } });
  expect(ancestorProof().stops).toStrictEqual([
    {
      dependentCount: 4,
      distance: 0,
      personId: 'child',
      side: null,
      unknownSides: [],
      unprovenIds: ['father', 'mother'],
    },
  ]);
});

test('tells which of the parents is still to find', () => {
  showFamily({ mother: { ...proven, mother: 'stepmother' } });
  const stop = ancestorProof().stops.find(({ personId }) => personId === 'mother');
  expect(stop?.unknownSides).toStrictEqual([FamilySide.FATHER]);
  expect(stop?.side).toBe(FamilySide.MOTHER);
});

test('counts in both places who is an ancestor twice', () => {
  expect(ancestorProof().hasRepeatedPeople).toBe(false);
  showFamily({ mother: { ...proven, father: 'grandfather' } });
  const { generations, hasRepeatedPeople, stops } = ancestorProof();
  expect(hasRepeatedPeople).toBe(true);
  expect(generations.at(1)?.all.document).toBe(EVERY_KNOWN_COUNT);
  expect(stops.filter(({ personId }) => personId === 'grandfather')).toHaveLength(1);
});

test('takes each place by its own path when one of them is weaker', () => {
  showFamily({ mother: { father: 'grandfather', proof: Proof.PROBABLE } });
  const { generations, stops } = ancestorProof();
  expect(generations.at(1)?.father.document).toBe(PAIR_COUNT);
  expect(generations.at(1)?.mother.probable).toBe(1);
  expect(stops.find(({ personId }) => personId === 'mother')?.dependentCount).toBe(0);
});

test('keeps the living closed to a guest', () => {
  setFamily({ ...familyWith({ child: proven, father: proven }), isGuest: true });
  const { generations, stops } = ancestorProof();
  expect(generations.at(0)?.all.reserved).toBe(PAIR_COUNT);
  expect(generations.at(1)?.all).toStrictEqual({ ...nothing, document: 1, reserved: 1, total: 4 });
  expect(stops.map(({ personId }) => personId)).toStrictEqual(['grandfather']);
});

test('finds the first generation that is not complete', () => {
  const { generations } = ancestorProof();
  expect(firstIncomplete(generations, ({ all }) => all)).toBe(PAIR_COUNT);
  expect(firstIncomplete(generations, ({ father }) => father)).toBe(EVERY_KNOWN_COUNT);
});

test('shows the parents to find when nobody is known above', () => {
  viewState.rootId = 'companion';
  const { generations, stops } = ancestorProof();
  expect(generations.map(({ all }) => all)).toStrictEqual([nothing]);
  expect(stops.map(({ distance }) => distance)).toStrictEqual([0]);
});
