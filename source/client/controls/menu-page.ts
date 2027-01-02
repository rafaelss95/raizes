import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { dayKey } from '#source/client/controls/day-key';
import { changeMenu, MenuPage, menuState } from '#source/client/controls/menu-state';

export function setMenuOpen(isOpen: boolean): void {
  changeMenu({ isOpen });
  if (isOpen) {
    changeMenu({ hasNews: false });
    storeText(StorageKey.MENU, dayKey(new Date()));
  } else if (menuState.current().page === MenuPage.ADMINISTRATION) {
    turnMenuTo(MenuPage.MAIN);
  }
}

export function turnMenuTo(page: MenuPage): void {
  changeMenu({ page });
  switch (page) {
    case MenuPage.ADMINISTRATION:
      openedWindow(WindowName.ADMINISTRATION);
      break;
    case MenuPage.MAIN:
      closedWindow(WindowName.ADMINISTRATION);
      break;
  }
}
