import type { Place } from '#source/client/context-menu/menu-place';
import type { PersonAction } from '#source/client/context-menu/person-action';
import { Store } from '#source/client/app/store';

export const menuStore = new Store<ShownMenu>({
  actions: [],
  isOpen: false,
  personId: null,
  point: { x: 0, y: 0 },
});
const state: FocusState = { focusBeforeOpening: null };

export function closeMenu(): void {
  if (!isMenuOpen()) {
    return;
  }
  hideMenu();
  if (state.focusBeforeOpening?.isConnected === true) {
    state.focusBeforeOpening.focus({ preventScroll: true });
  }
}

export function hideMenu(): void {
  menuStore.change({ ...menuStore.current(), isOpen: false });
}

export function isMenuOpen(): boolean {
  return menuStore.current().isOpen;
}

export function showMenu(menu: OpenMenu): void {
  const { activeElement } = document;
  if (!isMenuOpen()) {
    state.focusBeforeOpening = activeElement instanceof HTMLElement ? activeElement : null;
  }
  menuStore.change({ ...menu, isOpen: true });
}

type FocusState = { focusBeforeOpening: HTMLElement | null };

type OpenMenu = { actions: ReadonlyArray<PersonAction>; personId: string | null; point: Place };

type OpenState = { isOpen: boolean };

type ShownMenu = OpenMenu & OpenState;
