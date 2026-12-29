import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { closestElement, isInside } from '#source/client/controls/elements';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { elementOf } from '#source/client/page/dom';

const HALF = 0.5;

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
      revealLegendHits();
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

function areOverlapping(one: DOMRect, other: DOMRect): boolean {
  return (
    one.right > other.left &&
    one.left < other.right &&
    one.bottom > other.top &&
    one.top < other.bottom
  );
}

function revealLegendHits(): void {
  const view = elementOf('viewport', HTMLElement).getBoundingClientRect();
  const world = elementOf('world', HTMLElement);
  const hits = [...world.querySelectorAll('.card.legend-hit')];
  const bounds = hits.map((card) => card.getBoundingClientRect());
  const first = bounds.at(0);
  if (first == null || bounds.some((card) => areOverlapping(card, view))) {
    return;
  }
  pageAction('moveView')(
    view.left - first.left + (view.width - first.width) * HALF,
    view.top - first.top + (view.height - first.height) * HALF,
    true,
  );
}
