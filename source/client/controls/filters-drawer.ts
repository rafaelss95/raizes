import type { PreparationStep } from '#source/client/app/preparation-step';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isDrawerOpen } from '#source/client/controls/drawer-space';
import { isHidden } from '#source/client/controls/elements';
import { changeFilters, filtersState, newFilters } from '#source/client/controls/filters-state';
import { newPeople } from '#source/client/family/new-items';
import { TraitKind, traitSteps } from '#source/client/family/person-traits';
import { elementOf, isPhone } from '#source/client/page/dom';
import { isFamilyView } from '#source/client/views/shown-view';

const OPEN_LIST_SELECTOR = '[data-element="filters-drawer"] [aria-expanded="true"]';
const lastKey = { hadOpenList: false };

export function filterSteps(): ReadonlyArray<PreparationStep> {
  return [...traitSteps(), (): void => changeFilters({ hasTraits: true })];
}

export function leaveFilters(): void {
  setDrawerOpen(false);
  elementOf('filters-button', HTMLElement).focus();
}

export function startFiltersDrawer(): void {
  changeFilters(newFilters());
  registerWindow(WindowName.FILTERS, {
    close: () => setDrawerOpen(false),
    open: () => setDrawerOpen(!isFamilyView()),
  });
  document.addEventListener(
    'keydown',
    () => {
      lastKey.hadOpenList = document.querySelector(OPEN_LIST_SELECTOR) != null;
    },
    true,
  );
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && canCloseWithEscape()) {
      leaveFilters();
    }
  });
}

export function toggleFilters(): void {
  setDrawerOpen(!isDrawerOpen());
}

function canCloseWithEscape(): boolean {
  return isDrawerOpen() && isHidden(elementOf('person-panel', HTMLElement)) && !lastKey.hadOpenList;
}

function setDrawerOpen(isOpen: boolean): void {
  if (isOpen && isPhone() && !isHidden(elementOf('person-panel', HTMLElement))) {
    pageAction('leavePanel')();
  }
  if (isOpen && !isDrawerOpen() && viewState.traits[TraitKind.NEWS] == null) {
    newPeople.refresh();
  }
  const { closeCount, hasTraits } = filtersState.current();
  const isClosing = isDrawerOpen() && !isOpen;
  changeFilters({
    closeCount: closeCount + Number(isClosing),
    hasTraits: isOpen || hasTraits,
    isOpen,
  });
  if (isOpen) {
    openedWindow(WindowName.FILTERS);
    pageAction('showFilters')();
  } else {
    closedWindow(WindowName.FILTERS);
  }
}
