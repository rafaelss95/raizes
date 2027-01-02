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
import { TraitKind } from '#source/client/family/person-traits';
import { elementOf, isPhone } from '#source/client/page/dom';
import { isFamilyView } from '#source/client/views/shown-view';

const OPEN_LIST_SELECTOR = '[data-element="filters-drawer"] [aria-expanded="true"]';
const lastKey = { hadOpenList: false };

export function leaveFilters(): void {
  setDrawerOpen(false);
  elementOf('filters-button', HTMLElement).focus();
}

export function startFiltersDrawer(): void {
  changeFilters(newFilters());
  const button = elementOf('filters-button', HTMLElement);
  registerWindow(WindowName.FILTERS, {
    close: () => setDrawerOpen(false),
    open: () => setDrawerOpen(!isFamilyView()),
  });
  button.addEventListener('click', () => setDrawerOpen(!isDrawerOpen()));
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

function canCloseWithEscape(): boolean {
  return isDrawerOpen() && isHidden(elementOf('person-panel', HTMLElement)) && !lastKey.hadOpenList;
}

function setDrawerOpen(isOpen: boolean): void {
  if (isOpen && isPhone() && !isHidden(elementOf('person-panel', HTMLElement))) {
    elementOf('close-panel', HTMLElement).click();
  }
  if (isOpen && !isDrawerOpen() && viewState.traits[TraitKind.NEWS] == null) {
    newPeople.refresh();
  }
  changeFilters({ isOpen, wasOpened: isOpen || filtersState.current().wasOpened });
  elementOf('filters-button', HTMLElement).setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    openedWindow(WindowName.FILTERS);
    pageAction('showFilters')();
  } else {
    closedWindow(WindowName.FILTERS);
  }
}
