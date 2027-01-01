import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import {
  isKeptByFilters,
  isMatch,
  isTreeFiltered,
  treeFilterKey,
} from '#source/client/controls/tree-matches';
import { family, setFamily } from '#source/client/family/family-store';
import { firmestFirst } from '#source/client/family/path-level';
import { LifeState, anyTrait, TraitKind } from '#source/client/family/person-traits';
import { sampleFamily } from '#tests/support/sample-family';

function keptIds(): ReadonlyArray<string> {
  return family().people.flatMap(({ id }) => (isKeptByFilters(id) ? [id] : []));
}

beforeEach(() => {
  setFamily(sampleFamily);
  Object.assign(viewState, { confirmations: firmestFirst, rootId: 'child', traits: anyTrait });
});

test('keeps everyone without a filter', () => {
  expect(isTreeFiltered()).toBe(false);
  expect(keptIds()).toHaveLength(sampleFamily.people.length);
});

test('keeps who matches and who links them to the start person', () => {
  const before = treeFilterKey();
  viewState.traits = { ...anyTrait, [TraitKind.LIVES]: [LifeState.DECEASED] };
  expect(treeFilterKey()).not.toBe(before);
  expect(isTreeFiltered()).toBe(true);
  expect(isMatch('grandfather')).toBe(true);
  expect(isMatch('father')).toBe(false);
  expect(keptIds()).toStrictEqual(['child', 'father', 'grandfather']);
});

test('follows both sides of the family to the matches', () => {
  viewState.traits = { ...anyTrait, [TraitKind.SURNAMES]: ['Serra'] };
  expect(keptIds()).toStrictEqual([
    'child',
    'father',
    'mother',
    'aunt',
    'companion',
    'grandmother',
  ]);
});

test('keeps only the start person when nobody matches', () => {
  viewState.traits = { ...anyTrait, [TraitKind.ERAS]: ['12'] };
  expect(keptIds()).toStrictEqual(['child']);
});
