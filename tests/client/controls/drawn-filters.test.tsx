import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { Reach, ViewId, viewState } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { isDrawerOpen, treeArea } from '#source/client/controls/drawer-space';
import { filterSteps } from '#source/client/controls/filters-drawer';
import { firmestFirst } from '#source/client/family/path-level';
import { anyTrait, TraitKind } from '#source/client/family/person-traits';
import { elementOf } from '#source/client/page/dom';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import {
  activeFiltersText,
  confirmationsText,
  controlsCopy,
} from '#source/client/texts/controls-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { traitLabels } from '#source/client/texts/trait-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  pressFiltersButton,
  showDrawnFilters,
} from '#tests/client/controls/fakes/drawn-filters-page';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { settled } from '#tests/client/windows/screen-page';
import { mapFamily } from '#tests/support/map-family';
import { sceneFamily } from '#tests/support/scene-family';

const CHANGED_FILTER_COUNT = 2;
const CHANGE_COUNT = 2;
const DRAWER_HEIGHT_IN_PIXELS = 250;
const DRAWER_WIDTH_IN_PIXELS = 300;
const PAGE_HEIGHT_IN_PIXELS = 600;

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
});

function drawer(): HTMLElement {
  return screen.getByTestId('filters-drawer');
}

function listButton(label: string): HTMLElement {
  return screen.getByRole('combobox', { name: label });
}

function pressEscape(target: Element = document.body): Promise<void> {
  return settled(() => {
    fireEvent.keyDown(target, { key: 'Escape' });
  });
}

function rootLength(name: string): string {
  return document.documentElement.style.getPropertyValue(name);
}

async function choose(label: string, option: string): Promise<void> {
  await openList(listButton(label));
  await settled(() => pressOption((name) => name.startsWith(option)));
}

test('opens beside the tree and closes with its button or Escape', async () => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(DRAWER_WIDTH_IN_PIXELS);
  const actions = await showDrawnFilters({ family: sceneFamily });
  const button = elementOf('filters-button', HTMLElement);
  expect(drawer()).not.toHaveAttribute('data-open');
  await pressFiltersButton();
  expect(drawer()).toHaveAttribute('data-open');
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(rootLength('--filters-width')).toBe('312px');
  expect(rootLength('--filters-height')).toBe('0px');
  expect(actions.frameView).toHaveBeenCalledOnce();
  await settled(() => screen.getByTestId('filters-close').click());
  expect(drawer()).not.toHaveAttribute('data-open');
  expect(rootLength('--filters-width')).toBe('0px');
  expect(button).toHaveFocus();
  await pressFiltersButton();
  elementOf('person-panel', HTMLElement).hidden = false;
  await pressEscape();
  expect(isDrawerOpen()).toBe(true);
  elementOf('person-panel', HTMLElement).hidden = true;
  await pressEscape();
  expect(isDrawerOpen()).toBe(false);
  expect(button).toHaveFocus();
});

test('covers the tree from below on a phone, and closes the panel of the person', async () => {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(DRAWER_HEIGHT_IN_PIXELS);
  vi.stubGlobal('innerHeight', PAGE_HEIGHT_IN_PIXELS);
  await showDrawnFilters({ family: sceneFamily, isSmallScreen: true });
  vi.spyOn(elementOf('viewport', HTMLElement), 'getBoundingClientRect').mockReturnValue(
    new DOMRect(
      0,
      PAGE_HEIGHT_IN_PIXELS - DRAWER_HEIGHT_IN_PIXELS - DRAWER_HEIGHT_IN_PIXELS,
      DRAWER_WIDTH_IN_PIXELS,
      DRAWER_HEIGHT_IN_PIXELS * CHANGE_COUNT,
    ),
  );
  expect(treeArea().isCovered).toBe(false);
  const leavePanel = vi.fn<() => void>();
  registerPageActions({ leavePanel });
  elementOf('person-panel', HTMLElement).hidden = false;
  await pressFiltersButton();
  expect(leavePanel).toHaveBeenCalledOnce();
  expect(treeArea()).toMatchObject({ height: DRAWER_HEIGHT_IN_PIXELS, isCovered: true });
  expect(rootLength('--filters-height')).toBe('250px');
});

test('opens with the fields that were drawn before', async () => {
  await showDrawnFilters({ family: sceneFamily });
  await settled(() => {
    for (const step of filterSteps()) {
      step();
    }
  });
  const [prepared] = within(drawer()).getAllByRole('combobox', { hidden: true });
  await pressFiltersButton();
  const [shown] = within(drawer()).getAllByRole('combobox');
  expect(shown).toBe(prepared);
  await pressFiltersButton();
  expect(prepared).not.toBeInTheDocument();
});

test('keeps a tree that was moved by hand', async () => {
  const { frameView } = await showDrawnFilters({ family: sceneFamily });
  fireEvent(elementOf('viewport', HTMLElement), new MouseEvent('pointermove', { buttons: 0 }));
  await pressFiltersButton();
  expect(frameView).toHaveBeenCalledOnce();
  fireEvent(elementOf('viewport', HTMLElement), new MouseEvent('pointermove', { buttons: 1 }));
  await pressFiltersButton();
  expect(frameView).toHaveBeenCalledOnce();
});

test('leaves the reading views where they are', async () => {
  const { moveView } = await showDrawnFilters({ family: sceneFamily, view: ViewId.FAMILY });
  await pressFiltersButton();
  expect(moveView).not.toHaveBeenCalled();
});

test('changes the reach and restores every filter', async () => {
  const actions = await showDrawnFilters({ family: sceneFamily });
  await pressFiltersButton();
  viewState.selectedId = 'aunt';
  await choose(pageCopy.reach, pageCopy.reachComplete);
  expect(viewState).toMatchObject({ reach: Reach.COMPLETE, selectedId: null });
  expect(actions.renderPanel).toHaveBeenCalledOnce();
  expect(elementOf('filters-badge', HTMLElement)).toHaveTextContent(String(CHANGED_FILTER_COUNT));
  expect(elementOf('filters-button', HTMLElement)).toHaveAttribute(
    'aria-label',
    activeFiltersText(CHANGED_FILTER_COUNT),
  );
  expect(screen.getByTestId('filters-reset')).toHaveAttribute('data-shown');
  await settled(() => screen.getByTestId('filters-reset').click());
  expect(viewState.reach).toBe(Reach.DIRECT);
  expect(listButton(pageCopy.reach)).toHaveTextContent(pageCopy.reachDirect);
  expect(screen.getByTestId('filters-reset')).not.toHaveAttribute('data-shown');
  expect(screen.getByTestId('filters-close')).toHaveFocus();
});

test('adds the levels without proof to the confirmation and takes them out again', async () => {
  await showDrawnFilters({ family: sceneFamily });
  await pressFiltersButton();
  expect(listButton(pageCopy.confirmation)).toHaveTextContent(
    confirmationsText(openingConfirmations),
  );
  await openList(listButton(pageCopy.confirmation));
  for (const level of firmestFirst.filter((known) => !openingConfirmations.includes(known))) {
    await settled(() => pressOption((name) => name.startsWith(confidenceTexts.shortLevels[level])));
  }
  expect(viewState.confirmations).toStrictEqual(firmestFirst);
  expect(listButton(pageCopy.confirmation)).toHaveTextContent(controlsCopy.allBranches);
  expect(elementOf('filters-badge', HTMLElement)).not.toBeVisible();
  await settled(() => screen.getByTestId('filters-reset').click());
  expect(viewState.confirmations).toStrictEqual(openingConfirmations);
});

test('takes a branch off the tree and puts it back', async () => {
  await showDrawnFilters({ family: sceneFamily });
  await pressFiltersButton();
  await openList(listButton(pageCopy.branches));
  await settled(() => pressOption(/^Lago/u));
  expect(viewState.branches).toStrictEqual(['bosque']);
  expect(listButton(pageCopy.branches)).toHaveTextContent('Bosque');
  await settled(() => pressOption(/^Lago/u));
  expect(viewState.branches).toHaveLength(sceneFamily.branches.length);
  expect(listButton(pageCopy.branches)).toHaveTextContent(controlsCopy.allBranches);
});

test('highlights the fan instead of drawing it again, and hides the reach there', async () => {
  const actions = await showDrawnFilters({ family: sceneFamily, view: ViewId.FAN });
  const history = showAddress('?view=fan');
  await pressFiltersButton();
  expect(screen.queryByRole('combobox', { name: pageCopy.reach })).not.toBeInTheDocument();
  await openList(listButton(pageCopy.branches));
  await settled(() => pressOption(/^Lago/u));
  expect(history.address.search).toContain('branches=bosque');
  await settled(() => screen.getByTestId('filters-reset').click());
  expect(history.address.search).not.toContain('branches');
  expect(actions.updateHighlight).toHaveBeenCalledTimes(CHANGE_COUNT);
  expect(actions.highlightFanFamilies).toHaveBeenCalledTimes(CHANGE_COUNT);
  expect(actions.redrawWithMotion).not.toHaveBeenCalled();
});

test('closes an open list before the filters', async () => {
  await showDrawnFilters({ family: sceneFamily });
  await pressFiltersButton();
  await openList(listButton(pageCopy.branches));
  await vi.waitFor(() => expect(document.activeElement).toHaveRole('option'));
  await pressEscape(listButton(pageCopy.branches));
  expect(isDrawerOpen()).toBe(true);
  await vi.waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
  await pressEscape();
  expect(isDrawerOpen()).toBe(false);
});

test('draws the other filters when the drawer opens, each in its place', async () => {
  await showDrawnFilters({ family: mapFamily });
  expect(within(drawer()).queryByText(traitLabels[TraitKind.ERAS])).not.toBeInTheDocument();
  await pressFiltersButton();
  const fields = within(drawer()).getAllByRole('combobox');
  const labels = [
    [pageCopy.reach, pageCopy.confirmation],
    [TraitKind.DOCUMENTS, TraitKind.ERAS, TraitKind.PLACES, TraitKind.NEWS].map(
      (kind) => traitLabels[kind],
    ),
    [pageCopy.branches],
    [TraitKind.LIVES, TraitKind.SURNAMES].map((kind) => traitLabels[kind]),
  ].flat();
  expect(fields).toStrictEqual(labels.map((label) => listButton(label)));
});

test('explains each branch', async () => {
  await showDrawnFilters({ family: sceneFamily });
  await pressFiltersButton();
  await settled(() =>
    within(drawer())
      .getByRole('button', { name: panelCopy.helpWith(pageCopy.branches) })
      .click(),
  );
  await expect(screen.findByText('Lago:')).resolves.toBeVisible();
});

test('offers a guest no filter by documents', async () => {
  await showDrawnFilters({ family: { ...mapFamily, isGuest: true } });
  await pressFiltersButton();
  expect(screen.getByText(traitLabels[TraitKind.ERAS])).toBeInTheDocument();
  expect(screen.queryByText(traitLabels[TraitKind.DOCUMENTS])).not.toBeInTheDocument();
  expect(screen.queryByText(traitLabels[TraitKind.NEWS])).not.toBeInTheDocument();
});

test('marks the filter in use and restores everyone', async () => {
  await showDrawnFilters({ family: mapFamily });
  await pressFiltersButton();
  await openList(listButton(traitLabels[TraitKind.ERAS]));
  await settled(() => screen.getAllByText(controlsCopy.onlyThis).at(0)?.click());
  expect(viewState.traits[TraitKind.ERAS]).toHaveLength(1);
  expect(listButton(traitLabels[TraitKind.ERAS])).toHaveAttribute('data-filtered', 'true');
  await settled(() => screen.getByTestId('filters-reset').click());
  expect(viewState.traits).toStrictEqual(anyTrait);
  expect(listButton(traitLabels[TraitKind.ERAS])).toHaveAttribute('data-filtered', 'false');
});
