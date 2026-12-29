import { Reach, viewState } from '#source/client/app/view-state';
import { isDrawerOpen, makeRoomForDrawer } from '#source/client/controls/drawer-space';
import { isHidden } from '#source/client/controls/elements';
import { changeFilter, resetFilters } from '#source/client/controls/filter-changes';
import { closeSelects } from '#source/client/controls/select-menu';
import { elementOf, isPhone } from '#source/client/page/dom';

const reaches = new Map<string, Reach>(Object.values(Reach).map((reach) => [reach, reach]));

export function startFilterFields(): void {
  const select = elementOf('reach-select', HTMLSelectElement);
  select.addEventListener('change', () => {
    changeFilter(() => {
      viewState.reach = reaches.get(select.value) ?? Reach.DIRECT;
    });
  });
  elementOf('filters-reset', HTMLElement).addEventListener('click', () => {
    resetFilters();
    elementOf('filters-close', HTMLElement).focus({ preventScroll: true });
  });
}

export function startFiltersDrawer(): void {
  const button = elementOf('filters-button', HTMLElement);
  button.addEventListener('click', () => {
    setDrawerOpen(!isDrawerOpen());
  });
  elementOf('filters-close', HTMLElement).addEventListener('click', () => {
    setDrawerOpen(false);
    button.focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isHidden(elementOf('person-panel', HTMLElement))) {
      setDrawerOpen(false);
    }
  });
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
  }
  if (didChange) {
    makeRoomForDrawer();
  }
}
