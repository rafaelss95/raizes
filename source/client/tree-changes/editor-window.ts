import type { Sheet } from '#source/client/dialogs/sheet';
import { loadRole } from '#source/client/access/access-client';
import { canEditPerson } from '#source/client/access/edit-right';
import { closeSelects } from '#source/client/controls/select-menu';
import { confirmDiscard } from '#source/client/dialogs/discard-confirmation';
import { closeSheet, isSheetOpen } from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import { retryHtml } from '#source/client/suggestions/suggestions-markup';

export function closeFormSheet(sheet: Sheet, form: string): void {
  const close = (): void => {
    closeSelects();
    closeSheet(sheet);
  };
  if (isSheetOpen(sheet) && !confirmDiscard(form, close)) {
    close();
  }
}

export async function drawForEditor(
  sheet: Sheet,
  screen: EditorScreen,
  draw: () => void,
): Promise<void> {
  const { openNumber } = screen;
  const { failure, isAdministrator } = await loadRole();
  if (openNumber !== screen.openNumber || !isSheetOpen(sheet)) {
    return;
  }
  if (failure != null) {
    const body = elementOf(sheet.element, HTMLElement).querySelector('.dialog-body');
    body?.replaceChildren();
    body?.insertAdjacentHTML('afterbegin', retryHtml(failure));
  } else if (isAdministrator && canEditPerson(screen.personId)) {
    draw();
  } else {
    closeSheet(sheet);
  }
}

type EditorScreen = { openNumber: number; personId: string };
