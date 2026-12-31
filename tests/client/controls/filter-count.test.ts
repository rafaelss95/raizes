import { expect, test } from 'vitest';
import type { ActiveFilters } from '#source/client/controls/filter-count';
import { MapEra, Reach, ViewId } from '#source/client/app/view-state';
import { activeFilterCount } from '#source/client/controls/filter-count';

const BRANCH_COUNT = 4;
const firstFilters: ActiveFilters = {
  branchCount: BRANCH_COUNT,
  chosenBranchCount: BRANCH_COUNT,
  hasConfirmation: false,
  hasLegendFilter: false,
  isFanFamilyChosen: false,
  mapEra: MapEra.ALL,
  reach: Reach.DIRECT,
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

test.each([{ chosenBranchCount: 1 }, { hasConfirmation: true }])(
  'ignores %o in the family view',
  (changes) => {
    const filters = { ...firstFilters, ...changes };
    expect(activeFilterCount(filters)).toBe(1);
    expect(activeFilterCount({ ...filters, view: ViewId.FAMILY })).toBe(0);
  },
);

test('counts the era only in the map', () => {
  const filters = { ...firstFilters, mapEra: MapEra.RECENT };
  expect(activeFilterCount(filters)).toBe(0);
  expect(activeFilterCount({ ...filters, view: ViewId.MAP })).toBe(1);
});

test.each([{ count: 2, hasLegendFilter: true, isFanFamilyChosen: true }])(
  'adds the legend and the family of the fan',
  ({ count, ...filters }) => {
    expect(activeFilterCount({ ...firstFilters, ...filters })).toBe(count);
  },
);
