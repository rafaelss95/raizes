import type { ReactNode, Ref } from 'react';
import { useEffect, useRef } from 'react';
import { useStore } from '#source/client/app/use-store';
import { focusMenuButton } from '#source/client/controls/menu-items';
import { setMenuOpen, turnMenuTo } from '#source/client/controls/menu-page';
import { MenuPage, menuState } from '#source/client/controls/menu-state';
import { DropMenu } from '#source/client/design-system/drop-menu';
import { AdminPageItems } from '#source/client/features/menu/admin-items';
import { MainItems } from '#source/client/features/menu/main-items';
import { menuCopy } from '#source/client/texts/controls-texts';

export function MenuScreen(): ReactNode {
  const { hasNews, isOpen, page } = useStore(menuState);
  const focused = useRef<HTMLButtonElement>(null);
  const openPage = isOpen ? page : MenuPage.MAIN;
  const shownPage = useRef(MenuPage.MAIN);
  useEffect(() => {
    if (shownPage.current !== openPage && isOpen) {
      focused.current?.focus({ preventScroll: true });
    }
    shownPage.current = openPage;
  }, [isOpen, openPage]);
  return (
    <DropMenu.Root
      hasNews={hasNews}
      isOpen={isOpen}
      label={isOpen ? menuCopy.close : menuCopy.open}
      onClose={closeMenu}
      onEscape={leavePage}
      onToggle={() => setMenuOpen(!isOpen)}
      pageKey={page}
    >
      <PageItems focusRef={focused} page={page} />
    </DropMenu.Root>
  );
}

function closeMenu(): void {
  setMenuOpen(false);
}

function PageItems({ focusRef, page }: PageItemsProps): ReactNode {
  switch (page) {
    case MenuPage.ADMINISTRATION:
      return <AdminPageItems backRef={focusRef} />;
    case MenuPage.MAIN:
      return <MainItems adminRef={focusRef} />;
  }
}

function leavePage(): void {
  switch (menuState.current().page) {
    case MenuPage.ADMINISTRATION:
      turnMenuTo(MenuPage.MAIN);
      break;
    case MenuPage.MAIN:
      closeMenu();
      focusMenuButton();
      break;
  }
}

type PageItemsProps = { focusRef: Ref<HTMLButtonElement>; page: MenuPage };
