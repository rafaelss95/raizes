import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { isHidden } from '#source/client/controls/elements';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { elementOf } from '#source/client/page/dom';
import { drawSources } from '#source/client/sources/sources-dialog';

const SOURCES_DIALOG_ID = 'sources-modal';
const windowNames = new Map([[SOURCES_DIALOG_ID, WindowName.SOURCES]]);
const openers = new Map<string, HTMLElement>();

export function openListDialog(id: string): void {
  const dialog = elementOf(id, HTMLElement);
  if (id === SOURCES_DIALOG_ID) {
    drawSources();
  }
  dialog.hidden = false;
  openedWindow(windowNames.get(id) ?? WindowName.SOURCES);
  dialog.querySelector('.dialog-body')?.scrollTo(0, 0);
  syncScrollLock();
  focusDialog(dialog, openers.get(id));
}

export function startListDialogs(): void {
  listenToOpener('sources-button', SOURCES_DIALOG_ID);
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
  closedWindow(windowNames.get(id) ?? WindowName.SOURCES);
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
