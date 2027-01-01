const openers = new WeakMap<HTMLElement, HTMLElement>();

export function focusWindow(windowElement: HTMLElement, button: HTMLElement | null = null): void {
  const opener = openerOf(button);
  if (opener != null) {
    openers.set(windowElement, opener);
  }
  windowElement.focus({ preventScroll: true });
}

export function returnFocus(windowElement: HTMLElement): void {
  openers.get(windowElement)?.focus({ preventScroll: true });
}

function openerOf(button: HTMLElement | null): HTMLElement | null {
  const { activeElement } = document;
  if (!(activeElement instanceof HTMLElement)) {
    return button;
  }
  const isFromMenu = activeElement.dataset.element === 'menu-button';
  return isFromMenu ? activeElement : (button ?? activeElement);
}
