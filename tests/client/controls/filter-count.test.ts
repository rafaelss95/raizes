import { expect, test } from 'vitest';
import type { ActiveFilters } from '#source/client/controls/filter-count';
import { Reach, ViewId } from '#source/client/app/view-state';
import { activeFilterCount } from '#source/client/controls/filter-count';

const BRANCH_COUNT = 4;
const firstFilters: ActiveFilters = {
  branchCount: BRANCH_COUNT,
  chosenBranchCount: BRANCH_COUNT,
  hasConfirmation: false,
  isFanFamilyChosen: false,
  reach: Reach.DIRECT,
  traitCount: 0,
  view: ViewId.CANOPY,
};

test('counts nothing when every filter keeps its first value', () => {
  expect(activeFilterCount(firstFilters)).toBe(0);
});

test('counts the reach only in the canopy and the lines', () => {
  const filters = { ...firstFilters, reach: Reach.COMPLETE };
  expect(activeFilterCount(filters)).toBe(1);
  expect(activeFilterCount({ ...filters, view: ViewId.LINES })).toBe(1);
  expect(activeFilterCount({ ...filters, view: ViewId.FAN })).toBe(0);
});

test.each([{ chosenBranchCount: 1 }, { hasConfirmation: true }, { traitCount: 1 }])(
  'ignores %o in the family view',
  (changes) => {
    const filters = { ...firstFilters, ...changes };
    expect(activeFilterCount(filters)).toBe(1);
    expect(activeFilterCount({ ...filters, view: ViewId.FAMILY })).toBe(0);
  },
);

test('adds every filter of the people and the family of the fan', () => {
  const traitCount = 2;
  const filters = { ...firstFilters, isFanFamilyChosen: true, traitCount };
  expect(activeFilterCount(filters)).toBe(traitCount + 1);
});
