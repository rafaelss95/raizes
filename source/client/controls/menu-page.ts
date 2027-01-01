import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { elementOf } from '#source/client/page/dom';

export enum MenuPage {
  ADMINISTRATION = 'administration',
  MAIN = 'main',
}

export function isAdministrationShown(): boolean {
  return elementOf('menu-list', HTMLElement).dataset.page === MenuPage.ADMINISTRATION;
}

export function menuPageOrNull(value: string | undefined): MenuPage | null {
  return Object.values(MenuPage).find((page) => page === value) ?? null;
}

export function showMenuPage(page: MenuPage): void {
  const list = elementOf('menu-list', HTMLElement);
  list.dataset.page = page;
  list.scrollTo(0, 0);
  switch (page) {
    case MenuPage.ADMINISTRATION:
      openedWindow(WindowName.ADMINISTRATION);
      break;
    case MenuPage.MAIN:
      closedWindow(WindowName.ADMINISTRATION);
      break;
  }
}
