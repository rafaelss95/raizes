import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { personOf, setFamily } from '#source/client/family/family-store';
import { activeFilters, isLegendMatch } from '#source/client/tree/highlight';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  viewState.legendFilter = null;
});

test('reads the filter of the legend', () => {
  expect(activeFilters()).toStrictEqual([]);
  viewState.legendFilter = 'deceased';
  expect(activeFilters()).toStrictEqual(['deceased']);
});

test.each([
  ['deceased', 'grandfather', true],
  ['deceased', 'child', false],
  ['family', 'child', true],
  ['green', 'child', false],
  ['indexed', 'child', false],
  ['unknown', 'child', true],
])('matches the filter %s with %s', (filter, id, isMatch) => {
  expect(isLegendMatch(filter, null, personOf(id))).toBe(isMatch);
});
