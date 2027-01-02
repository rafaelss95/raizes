import { currentPermissions } from '#source/client/access/access-role';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { shownAdminItems } from '#source/client/controls/admin-items';
import { turnMenuTo } from '#source/client/controls/menu-page';
import { changeMenu, MenuPage, menuState } from '#source/client/controls/menu-state';

export function hasAdminPage(): boolean {
  return menuState.current().adminItems.length > 1;
}

export function showAdminMenu(): void {
  const { canReview } = currentPermissions();
  storeText(StorageKey.ADMINISTRATOR, canReview ? 'true' : null);
  changeMenu({ adminItems: shownAdminItems(), hasSentSuggestions: !canReview });
  if (!hasAdminPage() && menuState.current().page === MenuPage.ADMINISTRATION) {
    turnMenuTo(MenuPage.MAIN);
  }
}
