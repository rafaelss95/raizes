import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { GodparentScreen } from '#source/client/features/godparents/godparent-screen';
import { baptismsWithGodparent } from '#source/client/godparents/godparent-baptisms';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { registerScreen } from '#source/client/windows/register-screen';

export function startGodparent(): void {
  registerPageActions({
    openGodparent: (name, childId) =>
      showWindow(WindowName.GODPARENT, godparentKey({ baptismId: childId, name })),
  });
  registerScreen({
    canOpen: (key) => baptismsWithGodparent(key).length > 0,
    name: WindowName.GODPARENT,
    screen: GodparentScreen,
  });
}
