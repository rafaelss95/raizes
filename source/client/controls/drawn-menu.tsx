import { registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { noop } from '#source/client/design-system/noop';
import { MenuScreen } from '#source/client/features/menu/menu-screen';
import { elementOf } from '#source/client/page/dom';

export function startDrawnMenu(): void {
  registerPageActions({ showMenu: noop });
  showIn(elementOf('menu', HTMLElement), <MenuScreen />);
}
