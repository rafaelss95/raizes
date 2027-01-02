import { registerPageActions } from '#source/client/app/page-actions';
import { fillSlot, PageSlot } from '#source/client/app/page-slots';
import { noop } from '#source/client/design-system/noop';
import { MenuScreen } from '#source/client/features/menu/menu-screen';

export function startDrawnMenu(): void {
  registerPageActions({ showMenu: noop });
  fillSlot(PageSlot.MENU, <MenuScreen />);
}
