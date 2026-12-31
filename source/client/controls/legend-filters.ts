import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { closestElement, isInside } from '#source/client/controls/elements';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { elementOf } from '#source/client/page/dom';
import { revealHits } from '#source/client/tree/viewport';

export function startLegendFilters(): void {
  document.addEventListener('click', (event) => {
    const filter = closestElement(event, '.legend-filter')?.dataset.filter;
    if (filter == null) {
      return;
    }
    viewState.legendFilter = viewState.legendFilter === filter ? null : filter;
    syncLegendButtons();
    pageAction('updateHighlight')();
    if (viewState.legendFilter != null) {
      revealHits();
    }
    updateFiltersBadge();
  });
}

export function startLegendPopup(): void {
  const button = elementOf('legend-button', HTMLElement);
  const popup = elementOf('legend-popup', HTMLElement);
  const setOpen = (isOpen: boolean): void => {
    popup.classList.toggle('open', isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
  };
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!popup.classList.contains('open'));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!isInside(popup, event) && !isInside(button, event)) {
      setOpen(false);
    }
  });
}

export function syncLegendButtons(): void {
  for (const button of document.querySelectorAll<HTMLElement>('.legend-filter')) {
    const isPressed = button.dataset.filter === viewState.legendFilter;
    button.setAttribute('aria-pressed', String(isPressed));
  }
}
