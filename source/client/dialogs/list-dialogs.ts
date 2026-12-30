import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { drawArchive } from '#source/client/archive/archive-dialog';
import { isHidden } from '#source/client/controls/elements';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { elementOf } from '#source/client/page/dom';

const ARCHIVE_DIALOG_ID = 'archive-modal';
const windowNames = new Map([[ARCHIVE_DIALOG_ID, WindowName.ARCHIVE]]);
const openers = new Map<string, HTMLElement>();

export function openListDialog(id: string): void {
  const dialog = elementOf(id, HTMLElement);
  if (id === ARCHIVE_DIALOG_ID) {
    drawArchive();
  }
  dialog.hidden = false;
  openedWindow(windowNames.get(id) ?? WindowName.ARCHIVE);
  dialog.querySelector('.dialog-body')?.scrollTo(0, 0);
  syncScrollLock();
  focusDialog(dialog, openers.get(id));
}

export function startListDialogs(): void {
  listenToOpener('archive-button', ARCHIVE_DIALOG_ID);
  for (const [id, name] of windowNames) {
    const dialog = elementOf(id, HTMLElement);
    registerWindow(name, {
      close: () => {
        closeListDialog(id);
      },
      open: () => {
        openListDialog(id);
      },
    });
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
      for (const id of windowNames.keys()) {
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
  closedWindow(windowNames.get(id) ?? WindowName.ARCHIVE);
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
