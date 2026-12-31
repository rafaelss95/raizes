import type { WindowName } from '#source/client/app/open-windows';
import { closedWindow, openedWindow, registerWindow } from '#source/client/app/open-windows';
import { ignoreFailure, isHidden } from '#source/client/controls/elements';
import { startDismissal } from '#source/client/dialogs/dialog-dismissal';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { elementOf } from '#source/client/page/dom';

export function closeSheet({ element, name }: Sheet): void {
  const dialog = elementOf(element, HTMLElement);
  if (isHidden(dialog)) {
    return;
  }
  dialog.hidden = true;
  closedWindow(name);
  syncScrollLock();
  returnFocus(dialog);
  dialog.dispatchEvent(new Event('close'));
}

export function isSheetOpen({ element }: Sheet): boolean {
  return !isHidden(elementOf(element, HTMLElement));
}

export function listenToSheet(
  { element }: Sheet,
  onPress: ((button: HTMLButtonElement) => void) | null,
  onSubmit: () => Promise<void>,
): void {
  const dialog = elementOf(element, HTMLElement);
  dialog.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null && !button.matches('[data-dismiss]')) {
      onPress?.(button);
    }
  });
  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit().catch(ignoreFailure);
  });
}

export function showSheet(sheet: Sheet, value = ''): void {
  const dialog = elementOf(sheet.element, HTMLElement);
  const isOpen = isSheetOpen(sheet);
  dialog.hidden = false;
  openedWindow(sheet.name, value);
  dialog.querySelector('.dialog-body')?.scrollTo(0, 0);
  if (!isOpen) {
    syncScrollLock();
    focusDialog(dialog);
  }
}

export function startSheet(sheet: Sheet, open: (value: string) => void): void {
  const close = (): void => {
    closeSheet(sheet);
  };
  registerWindow(sheet.name, { close, open });
  startDismissal(elementOf(sheet.element, HTMLElement), close);
}

export type Sheet = { element: string; name: WindowName };
