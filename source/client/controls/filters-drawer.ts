import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Reach, viewState } from '#source/client/app/view-state';
import { isDrawerOpen, makeRoomForDrawer } from '#source/client/controls/drawer-space';
import { isHidden } from '#source/client/controls/elements';
import { changeFilter, resetFilters } from '#source/client/controls/filter-changes';
import { closeOpenMultiselect } from '#source/client/controls/multiselect';
import { closeSelects } from '#source/client/controls/select-menu';
import { elementOf, isPhone } from '#source/client/page/dom';
import { isFamilyView } from '#source/client/views/shown-view';

const OPEN_LIST_SELECTOR = '.floating-popup:not([hidden])';
const reaches = new Map<string, Reach>(Object.values(Reach).map((reach) => [reach, reach]));

export function startFilterFields(): void {
  const select = elementOf('reach-select', HTMLSelectElement);
  select.addEventListener('change', () =>
    changeFilter(() => {
      viewState.reach = reaches.get(select.value) ?? Reach.DIRECT;
    }),
  );
  elementOf('filters-reset', HTMLElement).addEventListener('click', () => {
    resetFilters();
    elementOf('filters-close', HTMLElement).focus({ preventScroll: true });
  });
}

export function startFiltersDrawer(): void {
  const button = elementOf('filters-button', HTMLElement);
  registerWindow(WindowName.FILTERS, {
    close: () => setDrawerOpen(false),
    open: () => setDrawerOpen(!isFamilyView()),
  });
  button.addEventListener('click', () => setDrawerOpen(!isDrawerOpen()));
  elementOf('filters-close', HTMLElement).addEventListener('click', () => {
    setDrawerOpen(false);
    button.focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && canCloseWithEscape()) {
      setDrawerOpen(false);
      button.focus();
    }
  });
}

function canCloseWithEscape(): boolean {
  return (
    isDrawerOpen() &&
    isHidden(elementOf('person-panel', HTMLElement)) &&
    document.querySelector(OPEN_LIST_SELECTOR) == null
  );
}

function setDrawerOpen(isOpen: boolean): void {
  if (isOpen && isPhone() && !isHidden(elementOf('person-panel', HTMLElement))) {
    elementOf('close-panel', HTMLElement).click();
  }
  const didChange = isOpen !== isDrawerOpen();
  elementOf('filters-drawer', HTMLElement).classList.toggle('open', isOpen);
  elementOf('filters-button', HTMLElement).setAttribute('aria-expanded', String(isOpen));
  if (!isOpen) {
    closeSelects();
    closeOpenMultiselect();
  }
  if (isOpen && didChange) {
    pageAction('drawTraitFields')();
  }
  if (didChange) {
    makeRoomForDrawer();
  }
  if (isOpen) {
    openedWindow(WindowName.FILTERS);
  } else {
    closedWindow(WindowName.FILTERS);
  }
}
