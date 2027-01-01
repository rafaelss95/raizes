import type { WindowName } from '#source/client/app/open-windows';
import { closedWindow, openedWindow, registerWindow } from '#source/client/app/open-windows';
import { ignoreFailure, isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { syncScrollLock } from '#source/client/windows/scroll-lock';
import { startDismissal } from '#source/client/windows/window-dismissal';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';

const IN_PLACE_CLASS = 'in-place';
const arriving = new WeakSet<HTMLElement>();

export function closeSheet({ element, name }: Sheet): void {
  const windowElement = elementOf(element, HTMLElement);
  if (isHidden(windowElement)) {
    return;
  }
  windowElement.classList.remove(IN_PLACE_CLASS);
  windowElement.hidden = true;
  closedWindow(name);
  syncScrollLock();
  returnFocus(windowElement);
  windowElement.dispatchEvent(new Event('close'));
}

export function isSheetOpen({ element }: Sheet): boolean {
  return !isHidden(elementOf(element, HTMLElement));
}

export function listenToSheet(
  { element }: Sheet,
  onPress: ((button: HTMLButtonElement) => void) | null,
  onSubmit: () => Promise<void>,
): void {
  const windowElement = elementOf(element, HTMLElement);
  windowElement.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null && !button.matches('[data-dismiss]')) {
      onPress?.(button);
    }
  });
  windowElement.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit().catch(ignoreFailure);
  });
}

export function showSheet(sheet: Sheet, value = ''): void {
  const windowElement = elementOf(sheet.element, HTMLElement);
  const isOpen = isSheetOpen(sheet);
  windowElement.hidden = false;
  openedWindow(sheet.name, value);
  windowElement.querySelector('.window-body')?.scrollTo(0, 0);
  if (!isOpen) {
    windowElement.classList.toggle(IN_PLACE_CLASS, arriving.delete(windowElement));
    syncScrollLock();
    focusWindow(windowElement);
  }
}

export function startSheet(sheet: Sheet, open: (value: string) => void): void {
  const close = (): void => closeSheet(sheet);
  registerWindow(sheet.name, { close, open });
  startDismissal(elementOf(sheet.element, HTMLElement), close);
}

export function takePlaceOf(sheet: Sheet, other: Sheet): void {
  if (!isSheetOpen(other)) {
    return;
  }
  closeSheet(other);
  elementOf(other.element, HTMLElement).classList.add(IN_PLACE_CLASS);
  arriving.add(elementOf(sheet.element, HTMLElement));
}

export type Sheet = { element: string; name: WindowName };
