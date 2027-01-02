import { registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot, showIn } from '#source/client/app/react-root';
import { viewState } from '#source/client/app/view-state';
import { personOf } from '#source/client/family/family-store';
import { PersonSheet } from '#source/client/features/person-sheet/person-sheet';
import { elementOf } from '#source/client/page/dom';
import { panelCopy } from '#source/client/texts/panel-texts';
import { centerAbovePanel } from '#source/client/tree/viewport';

const CENTER_DELAY_IN_MILLISECONDS = 30;
const drawings = { count: 0 };

export function startSheetDrawing(): void {
  registerPageActions({ centerAboveSheet, clearSheet, drawSheet, focusSheet });
}

function centerAboveSheet(id: string): void {
  setTimeout(() => centerAbovePanel(id), CENTER_DELAY_IN_MILLISECONDS);
}

function clearSheet(): void {
  const panel = sheetElement();
  if (panel.hidden === true) {
    leaveRoot(panel);
  }
}

function drawSheet(id: string): void {
  if (viewState.selectedId !== id) {
    return;
  }
  const panel = sheetElement();
  const person = personOf(id);
  drawings.count += 1;
  showIn(panel, <PersonSheet key={drawings.count} person={person} />);
  panel.setAttribute('aria-label', panelCopy.sheetOf(person.name));
  panel.hidden = false;
}

function focusSheet(): void {
  sheetElement()
    .querySelector<HTMLElement>('[data-part="close-panel"]')
    ?.focus({ preventScroll: true });
}

function sheetElement(): HTMLElement {
  return elementOf('person-panel', HTMLElement);
}
