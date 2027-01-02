import type { WindowName } from '#source/client/app/open-windows';
import { closedWindow, openedWindow, registerWindow } from '#source/client/app/open-windows';
import { isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { syncScrollLock } from '#source/client/windows/scroll-lock';
import { startDismissal } from '#source/client/windows/window-dismissal';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';

export function isSheetOpen({ element }: Sheet): boolean {
  return !isHidden(elementOf(element, HTMLElement));
}

export function showSheet(sheet: Sheet, value = ''): void {
  const windowElement = elementOf(sheet.element, HTMLElement);
  const isOpen = isSheetOpen(sheet);
  windowElement.hidden = false;
  openedWindow(sheet.name, value);
  windowElement.querySelector('.window-body')?.scrollTo(0, 0);
  if (!isOpen) {
    syncScrollLock();
    focusWindow(windowElement);
  }
}

export function startSheet(sheet: Sheet, open: (value: string) => void): void {
  const close = (): void => closeSheet(sheet);
  registerWindow(sheet.name, { close, open });
  startDismissal(elementOf(sheet.element, HTMLElement), close);
}

function closeSheet({ element, name }: Sheet): void {
  const windowElement = elementOf(element, HTMLElement);
  if (isHidden(windowElement)) {
    return;
  }
  windowElement.hidden = true;
  closedWindow(name);
  syncScrollLock();
  returnFocus(windowElement);
  windowElement.dispatchEvent(new Event('close'));
}

export type Sheet = { element: string; name: WindowName };
