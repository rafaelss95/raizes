const openers = new WeakMap<HTMLElement, HTMLElement>();
const screenOpeners = new Map<string, Element | null>();

export function focusWindow(windowElement: HTMLElement, button: HTMLElement | null = null): void {
  const opener = openerOf(button);
  if (opener != null) {
    openers.set(windowElement, opener);
  }
  windowElement.focus({ preventScroll: true });
}

export function rememberScreenOpener(element: string, opener: Element | null): void {
  screenOpeners.set(element, opener);
}

export function returnFocus(windowElement: HTMLElement): void {
  const opener = openers.get(windowElement);
  const target = opener?.isConnected === false ? screenOpenerOf(opener) : opener;
  target?.focus({ preventScroll: true });
}

function openerOf(button: HTMLElement | null): HTMLElement | null {
  const { activeElement } = document;
  if (!(activeElement instanceof HTMLElement)) {
    return button;
  }
  const isFromMenu = activeElement.dataset.element === 'menu-button';
  return isFromMenu ? activeElement : (button ?? activeElement);
}

function screenOpenerOf(removed: HTMLElement): HTMLElement | null {
  const element = removed.closest<HTMLElement>('[data-screen]')?.dataset.element ?? '';
  const opener = screenOpeners.get(element);
  return opener instanceof HTMLElement ? opener : null;
}
