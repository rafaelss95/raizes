import type { AdminItem } from '#source/client/controls/admin-items';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { Store } from '#source/client/app/store';

export enum MenuPage {
  ADMINISTRATION = 'administration',
  MAIN = 'main',
}

export const menuState = new Store<MenuState>(newMenu());

export function changeMenu(changes: Partial<MenuState>): void {
  menuState.change({ ...menuState.current(), ...changes });
}

export function newMenu(): MenuState {
  return {
    adminItems: [],
    hasNews: false,
    hasSentSuggestions: storedText(StorageKey.ADMINISTRATOR) == null,
    isOpen: false,
    page: MenuPage.MAIN,
    todayText: '',
  };
}

type MenuState = {
  adminItems: ReadonlyArray<AdminItem>;
  hasNews: boolean;
  hasSentSuggestions: boolean;
  isOpen: boolean;
  page: MenuPage;
  todayText: string;
};
