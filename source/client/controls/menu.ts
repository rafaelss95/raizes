import { loadRole } from '#source/client/access/access-client';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { hasAdminPage, showAdminMenu } from '#source/client/controls/admin-menu';
import { ignoreFailure } from '#source/client/controls/elements';
import { setMenuOpen, turnMenuTo } from '#source/client/controls/menu-page';
import { MenuPage, menuState, newMenu } from '#source/client/controls/menu-state';
import { showRole } from '#source/client/controls/shown-role';
import { elementOf } from '#source/client/page/dom';
import { hasManagement } from '#source/infrastructure/profile-permissions';

export function startMenu(): void {
  menuState.change(newMenu());
  elementOf('menu-button', HTMLElement).addEventListener('click', () => {
    setMenuOpen(true);
    pageAction('showMenu')();
  });
  registerWindow(WindowName.ADMINISTRATION, {
    close: () => turnMenuTo(MenuPage.MAIN),
    open: () => {
      openAdministration().catch(ignoreFailure);
    },
  });
  showAdministration().catch(ignoreFailure);
}

async function openAdministration(): Promise<void> {
  openedWindow(WindowName.ADMINISTRATION);
  if (!hasAdminPage()) {
    await showAdministration();
  }
  if (!openWindows().has(WindowName.ADMINISTRATION)) {
    return;
  }
  if (hasAdminPage()) {
    setMenuOpen(true);
    turnMenuTo(MenuPage.ADMINISTRATION);
    pageAction('showMenu')();
  } else {
    closedWindow(WindowName.ADMINISTRATION);
  }
}

async function showAdministration(): Promise<void> {
  const { failure, permissions } = await loadRole();
  if (failure == null && (hasManagement(permissions) || !permissions.canSend)) {
    showRole();
  } else if (failure == null) {
    showAdminMenu();
  }
}
