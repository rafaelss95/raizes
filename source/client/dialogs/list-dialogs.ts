import { isHidden } from '#source/client/controls/elements';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { elementOf } from '#source/client/page/dom';

const HYPOTHESES_DIALOG_ID = 'hypotheses-modal';
const SOURCES_DIALOG_ID = 'sources-modal';
const listDialogIds = [HYPOTHESES_DIALOG_ID, SOURCES_DIALOG_ID] as const;
const openers = new Map<string, HTMLElement>();

export function hideHypotheses(): void {
  elementOf(HYPOTHESES_DIALOG_ID, HTMLElement).hidden = true;
}

export function openListDialog(id: string): void {
  const dialog = elementOf(id, HTMLElement);
  dialog.hidden = false;
  dialog.querySelector('.dialog-body')?.scrollTo(0, 0);
  syncScrollLock();
  focusDialog(dialog, openers.get(id));
}

export function returnToHypotheses(): void {
  elementOf(HYPOTHESES_DIALOG_ID, HTMLElement).hidden = false;
  syncScrollLock();
}

export function startListDialogs(): void {
  listenToOpener('hypotheses-button', HYPOTHESES_DIALOG_ID);
  listenToOpener('sources-button', SOURCES_DIALOG_ID);
  for (const id of listDialogIds) {
    const dialog = elementOf(id, HTMLElement);
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        closeListDialog(id);
      }
    });
    for (const button of dialog.querySelectorAll('[data-close]')) {
      button.addEventListener('click', () => {
        closeListDialog(id);
      });
    }
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isHidden(elementOf('hypothesis-modal', HTMLElement))) {
      for (const id of listDialogIds) {
        closeListDialog(id);
      }
    }
  });
}

function closeListDialog(id: string): void {
  const dialog = elementOf(id, HTMLElement);
  if (isHidden(dialog)) {
    return;
  }
  dialog.hidden = true;
  syncScrollLock();
  returnFocus(dialog);
}

function listenToOpener(buttonId: string, dialogId: string): void {
  const button = elementOf(buttonId, HTMLElement);
  openers.set(dialogId, button);
  button.addEventListener('click', () => {
    openListDialog(dialogId);
  });
}
