import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { Reach, viewState } from '#source/client/app/view-state';
import { closeBranchList } from '#source/client/controls/branches-select';
import { confirmationIn } from '#source/client/controls/confirmation-filter';
import { isDrawerOpen, makeRoomForDrawer } from '#source/client/controls/drawer-space';
import { isHidden } from '#source/client/controls/elements';
import { changeFilter, resetFilters } from '#source/client/controls/filter-changes';
import { closeSelects } from '#source/client/controls/select-menu';
import { elementOf, isPhone } from '#source/client/page/dom';

const OPEN_LIST_SELECTOR = '.floating-popup:not([hidden])';
const reaches = new Map<string, Reach>(Object.values(Reach).map((reach) => [reach, reach]));

export function startFilterFields(): void {
  const select = elementOf('reach-select', HTMLSelectElement);
  select.addEventListener('change', () => {
    changeFilter(() => {
      viewState.reach = reaches.get(select.value) ?? Reach.DIRECT;
    });
  });
  const confirmation = elementOf('confirmation-select', HTMLSelectElement);
  confirmation.addEventListener('change', () => {
    changeFilter(() => {
      viewState.confirmation = confirmationIn(confirmation.value);
    });
  });
  elementOf('filters-reset', HTMLElement).addEventListener('click', () => {
    resetFilters();
    elementOf('filters-close', HTMLElement).focus({ preventScroll: true });
  });
}

export function startFiltersDrawer(): void {
  const button = elementOf('filters-button', HTMLElement);
  registerWindow(WindowName.FILTERS, {
    close: () => {
      setDrawerOpen(false);
    },
    open: () => {
      setDrawerOpen(true);
    },
  });
  button.addEventListener('click', () => {
    setDrawerOpen(!isDrawerOpen());
  });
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
    closeBranchList();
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
