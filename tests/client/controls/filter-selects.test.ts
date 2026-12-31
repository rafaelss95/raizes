import { expect, test, vi } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { freeTreeHeight } from '#source/client/controls/drawer-space';
import { chosenBranchesText } from '#source/client/controls/filter-selects';
import { dayKey } from '#source/client/controls/menu';
import { choicesAfterToggle } from '#source/client/controls/multiselect';
import { isDoubleTap } from '#source/client/controls/tree-gestures';
import { activeFiltersText, controlsCopy } from '#source/client/texts/controls-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';

const CLOSING_IN_MILLISECONDS = 300;
const allBranches = ['lago', 'bosque'];

test.each([
  { after: ['lago', 'bosque'], before: ['lago'], toggled: 'bosque' },
  { after: ['bosque'], before: ['lago', 'bosque'], toggled: 'lago' },
  { after: ['lago', 'bosque'], before: ['lago'], toggled: 'lago' },
])('turns $before into $after when $toggled is toggled', ({ after, before, toggled }) => {
  expect(choicesAfterToggle(allBranches, before, toggled)).toStrictEqual(after);
});

test('names the chosen branches in order', () => {
  const branches = [...sampleFamily.branches, { id: 'vale', name: 'Vale' }];
  expect(chosenBranchesText(branches, allBranches)).toBe('Bosque e Lago');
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

test('opens the list of branches and closes it with a press outside', () => {
  openWholePage();
  const button = controlOf('branches-button');
  button.click();
  expect(controlOf('branches-list').hidden).toBe(false);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  controlOf('viewport').fire('pointerdown');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('branches-list').hidden).toBe(true);
  expect(button.getAttribute('aria-expanded')).toBe('false');
  button.click();
  button.click();
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('branches-list').hidden).toBe(true);
});

test('takes a branch off the tree and puts it back', () => {
  openWholePage();
  const option = controlMatching('[data-option="lago"]');
  option.fire('click');
  expect(viewState.branches).toStrictEqual(['bosque']);
  expect(option.getAttribute('aria-selected')).toBe('false');
  expect(controlOf('branches-text').textContent).toBe('Bosque');
  option.fire('click');
  expect(viewState.branches).toHaveLength(allBranches.length);
  expect(controlOf('branches-text').textContent).toBe(controlsCopy.allBranches);
});

test('moves through the list with the keyboard and closes it with Escape', () => {
  openWholePage();
  const button = controlOf('branches-button');
  const list = controlOf('branches-list');
  button.fire('keydown', { key: 'ArrowDown' });
  expect(list.hidden).toBe(false);
  expect(controlMatching('[data-element="branches-list"] [data-option]:focus').dataset.option).toBe(
    'bosque',
  );
  list.fire('keydown', { key: 'ArrowDown' });
  expect(controlMatching('[data-element="branches-list"] [data-option]:focus').dataset.option).toBe(
    'lago',
  );
  list.fire('keydown', { key: 'Enter' });
  expect(viewState.branches).toStrictEqual(['bosque']);
  list.fire('keydown', { key: 'ArrowUp' });
  expect(controlMatching('[data-element="branches-list"] [data-option]:focus').dataset.option).toBe(
    'bosque',
  );
  list.fire('keydown', { key: 'a' });
  pressPageKey('Escape');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(list.hidden).toBe(true);
  expect(button.matches(':focus')).toBe(true);
});
