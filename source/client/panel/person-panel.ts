import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { hideHelpNote } from '#source/client/controls/help-note';
import { findPerson } from '#source/client/family/family-store';
import { elementOf, isPhone } from '#source/client/page/dom';
import { meetPerson } from '#source/client/tree/newcomers';
import { restoreViewAfterPanel } from '#source/client/tree/viewport';

const CLOSE_MILLISECONDS = 280;

function closePanel(): void {
  const panel = panelElement();
  hideHelpNote();
  restoreViewAfterPanel();
  panel.hidden = true;
  if (panel.childElementCount > 0) {
    setTimeout(() => pageAction('clearSheet')(), CLOSE_MILLISECONDS);
  }
}

export function leavePanel(): void {
  viewState.selectedId = null;
  renderPanel();
  pageAction('updateHighlight')();
}

export function renderPanel(): void {
  const person = findPerson(viewState.selectedId);
  if (person == null) {
    closePanel();
  } else {
    hideHelpNote();
    pageAction('drawSheet')(person.id);
    meetPerson(person.id);
  }
  updateAddress();
}

export function selectPerson(id: string): void {
  viewState.selectedId = id;
  renderPanel();
  pageAction('updateHighlight')();
  if (isPhone()) {
    pageAction('centerAboveSheet')(id);
  }
}

export function startPersonPanel(): void {
  panelElement().addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && viewState.selectedId != null) {
      event.stopPropagation();
      const id = CSS.escape(viewState.selectedId);
      const card = document.querySelector<HTMLElement>(`.card[data-id="${id}"]`);
      leavePanel();
      card?.focus({ preventScroll: true });
    }
  });
}

function panelElement(): HTMLElement {
  return elementOf('person-panel', HTMLElement);
}
