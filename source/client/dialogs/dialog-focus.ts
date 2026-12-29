import { elementOf } from '#source/client/page/dom';

const MENU_SELECTOR = '[data-element="menu"]';
const openers = new WeakMap<HTMLElement, HTMLElement>();

export function focusDialog(dialog: HTMLElement, button: HTMLElement | null = null): void {
  const opener = openerOf(button);
  if (opener != null) {
    openers.set(dialog, opener);
  }
  dialog.focus({ preventScroll: true });
}

export function returnFocus(dialog: HTMLElement): void {
  openers.get(dialog)?.focus({ preventScroll: true });
}

function openerOf(button: HTMLElement | null): HTMLElement | null {
  const { activeElement } = document;
  if (!(activeElement instanceof HTMLElement)) {
    return button;
  } else if (activeElement.closest(MENU_SELECTOR) != null) {
    return elementOf('menu-button', HTMLElement);
  }
  return button ?? activeElement;
}
