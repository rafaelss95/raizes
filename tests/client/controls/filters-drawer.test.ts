import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, ViewId, viewState } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { freeTreeHeight, releaseView, treeArea } from '#source/client/controls/drawer-space';
import { firmestFirst } from '#source/client/family/path-level';
import {
  activeFiltersText,
  confirmationsText,
  controlsCopy,
} from '#source/client/texts/controls-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlOf,
  fireOnWindow,
  pageRoot,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const CHANGE_COUNT = 3;

beforeEach(releaseView);

function chooseReach(value: string): void {
  controlOf('reach-select').value = value;
  controlOf('reach-select').fire('change');
}

test('opens beside the tree and closes with its button or Escape', () => {
  const actions = startSampleControls();
  const drawer = controlOf('filters-drawer');
  const root = pageRoot();
  drawer.offsetWidth = 300;
  controlOf('filters-button').click();
  expect(drawer.classList.contains('open')).toBe(true);
  expect(controlOf('filters-button').getAttribute('aria-expanded')).toBe('true');
  expect(root.style['--filters-width']).toBe('312px');
  expect(root.style['--filters-height']).toBe('0px');
  expect(actions.frameView).toHaveBeenCalledOnce();
  controlOf('filters-close').click();
  expect(drawer.classList.contains('open')).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('filters-button'));
  controlOf('filters-button').click();
  controlOf('person-panel').hidden = false;
  pressPageKey('Escape');
  expect(drawer.classList.contains('open')).toBe(true);
  controlOf('person-panel').hidden = true;
  pressPageKey('Escape');
  expect(drawer.classList.contains('open')).toBe(false);
});

test('covers the tree from below on a phone', () => {
  startSampleControls({ isPhone: true });
  const drawer = controlOf('filters-drawer');
  drawer.offsetHeight = 250;
  controlOf('viewport').bounds = {
    bottom: 600,
    height: 500,
    left: 0,
    right: 390,
    top: 100,
    width: 390,
  };
  expect(treeArea()).toStrictEqual({
    height: 500,
    isCovered: false,
    left: 0,
    top: 100,
    width: 390,
  });
  controlOf('person-panel').hidden = false;
  controlOf('close-panel').addEventListener('click', () => {
    controlOf('person-panel').hidden = true;
  });
  controlOf('filters-button').click();
  expect(controlOf('person-panel').hidden).toBe(true);
  expect(treeArea()).toMatchObject({ height: 250, isCovered: true });
  expect(pageRoot().style['--filters-height']).toBe('250px');
});

test.each([
  { coveredHeight: 100, free: 400, treeHeight: 500 },
  { coveredHeight: 450, free: 200, treeHeight: 500 },
  { coveredHeight: 50, free: 150, treeHeight: 150 },
])('leaves room for the tree above the filters', ({ coveredHeight, free, treeHeight }) =>
  expect(freeTreeHeight(treeHeight, coveredHeight)).toBe(free),
);

test('slides the tree when the filters push it', () => {
  startSampleControls();
  const views = controlOf('views');
  vi.spyOn(views, 'getBoundingClientRect')
    .mockReturnValueOnce({ ...views.bounds, left: 300 })
    .mockReturnValueOnce(views.bounds);
  controlOf('filters-button').click();
  expect(views.animate).toHaveBeenCalledOnce();
  expect(controlOf('reading-pane').animate).toHaveBeenCalledOnce();
});

test('keeps a tree that was moved by hand', () => {
  const { frameView } = startSampleControls();
  controlOf('viewport').fire('pointermove', { buttons: 0 });
  controlOf('filters-button').click();
  expect(frameView).toHaveBeenCalledOnce();
  controlOf('viewport').fire('pointermove', { buttons: 1 });
  controlOf('filters-button').click();
  expect(frameView).toHaveBeenCalledOnce();
  fireOnWindow('resize');
  expect(pageRoot().style['--filters-width']).toBe('0px');
});

test('leaves the reading views where they are', () => {
  const { moveView } = startSampleControls();
  viewState.view = ViewId.FAMILY;
  controlOf('filters-button').click();
  expect(moveView).not.toHaveBeenCalled();
});

test('changes the reach and restores every filter', () => {
  const actions = startSampleControls();
  viewState.selectedId = 'aunt';
  chooseReach(Reach.COMPLETE);
  expect(viewState).toMatchObject({ reach: Reach.COMPLETE, selectedId: null });
  expect(actions.renderPanel).toHaveBeenCalledOnce();
  expect(controlOf('filters-badge').textContent).toBe('1');
  expect(controlOf('filters-button').ariaLabel).toBe(activeFiltersText(1));
  controlOf('filters-reset').click();
  expect(viewState.reach).toBe(Reach.DIRECT);
  expect(controlOf('reach-select').value).toBe(Reach.DIRECT);
  expect(controlOf('filters-badge').textContent).toBe('1');
  expect(FakeElement.focused).toBe(controlOf('filters-close'));
});

test('adds the levels without proof to the confirmation and takes them out again', () => {
  startSampleControls();
  viewState.confirmations = openingConfirmations;
  controlOf('confirmation-very-probable').click();
  controlOf('confirmation-probable').click();
  expect(viewState.confirmations).toStrictEqual(firmestFirst);
  expect(controlOf('confirmation-text').textContent).toBe(controlsCopy.allBranches);
  expect(controlOf('filters-badge').hidden).toBe(true);
  expect(controlOf('filters-reset').classList.contains('unused')).toBe(false);
  controlOf('filters-reset').click();
  expect(viewState.confirmations).toStrictEqual(openingConfirmations);
  expect(controlOf('confirmation-text').textContent).toBe(confirmationsText(openingConfirmations));
  expect(controlOf('filters-badge').textContent).toBe('1');
  expect(controlOf('filters-reset').classList.contains('unused')).toBe(true);
});

test('highlights the fan instead of drawing it again', () => {
  const actions = startSampleControls();
  const history = showAddress('?view=fan');
  viewState.view = ViewId.FAN;
  chooseReach('unknown');
  expect(viewState.reach).toBe(Reach.DIRECT);
  chooseReach(Reach.SIBLINGS);
  expect(history.address.search).toBe('?view=fan&reach=siblings');
  controlOf('filters-reset').click();
  expect(history.address.search).toBe('?view=fan');
  expect(actions.updateHighlight).toHaveBeenCalledTimes(CHANGE_COUNT);
  expect(actions.highlightFanFamilies).toHaveBeenCalledTimes(CHANGE_COUNT);
  expect(actions.redrawWithMotion).not.toHaveBeenCalled();
});

test('closes an open list before the filters, and returns the focus', () => {
  startSampleControls();
  const drawer = controlOf('filters-drawer');
  controlOf('filters-button').click();
  controlOf('branches-button').click();
  pressPageKey('Escape');
  expect(drawer.classList.contains('open')).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('branches-button'));
  controlOf('branches-button').click();
  controlOf('filters-close').click();
  expect(controlOf('branches-button').getAttribute('aria-expanded')).toBe('false');
  controlOf('branches-list').hidden = true;
  controlOf('filters-button').click();
  pressPageKey('Escape');
  expect(drawer.classList.contains('open')).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('filters-button'));
});
