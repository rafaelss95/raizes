import { expect, test } from 'vitest';
import { branchesAfterToggle, chosenBranchesText } from '#source/client/controls/branches-select';
import { freeTreeHeight } from '#source/client/controls/drawer-space';
import { dayKey } from '#source/client/controls/menu';
import { isDoubleTap } from '#source/client/controls/tree-gestures';
import { activeFiltersText, controlsCopy } from '#source/client/texts/controls-texts';
import { sampleFamily } from '#tests/support/sample-family';

const allBranches = ['lago', 'bosque'];

test.each([
  { after: ['lago', 'bosque'], before: ['lago'], toggled: 'bosque' },
  { after: ['bosque'], before: ['lago', 'bosque'], toggled: 'lago' },
  { after: ['lago', 'bosque'], before: ['lago'], toggled: 'lago' },
])('turns $before into $after when $toggled is toggled', ({ after, before, toggled }) => {
  expect(branchesAfterToggle(allBranches, before, toggled)).toStrictEqual(after);
});

test('names the chosen branches in order', () => {
  const branches = [...sampleFamily.branches, { id: 'vale', name: 'Vale' }];
  expect(chosenBranchesText(branches, allBranches)).toBe('Bosque, Lago');
  expect(chosenBranchesText(branches, [...allBranches, 'vale'])).toBe(controlsCopy.allBranches);
});

test.each([
  { covered: 300, free: 500, tree: 800 },
  { covered: 700, free: 200, tree: 800 },
  { covered: 100, free: 150, tree: 150 },
])('keeps $free pixels of the tree in view', ({ covered, free, tree }) => {
  expect(freeTreeHeight(tree, covered)).toBe(free);
});

test('writes the day with two digits for the month and the day', () => {
  expect(dayKey(new Date('2026-01-05T12:00:00'))).toBe('2026-01-05');
});

test.each([
  { distance: 10, elapsedTime: 200, isDouble: true },
  { distance: 0, elapsedTime: 400, isDouble: false },
  { distance: 50, elapsedTime: 200, isDouble: false },
])('takes only two close and quick taps as a double tap', ({ isDouble, ...taps }) => {
  expect(isDoubleTap(taps)).toBe(isDouble);
});

test.each([
  { ending: controlsCopy.filters, filterCount: 0 },
  { ending: '1 filtro ativo', filterCount: 1 },
  { ending: '2 filtros ativos', filterCount: 2 },
])('says how many filters are on', ({ ending, filterCount }) => {
  expect(activeFiltersText(filterCount).endsWith(ending)).toBe(true);
});
