import {
  closedWindow,
  openedWindow,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AppearanceScreen } from '#source/client/features/appearance/appearance-screen';
import { registerScene } from '#source/client/windows/register-screen';

export function startAppearance(): void {
  registerPageActions({ openAppearance: () => showWindow(WindowName.APPEARANCE, '') });
  registerScene({
    close: () => closedWindow(WindowName.APPEARANCE),
    name: WindowName.APPEARANCE,
    open: (value) => openedWindow(WindowName.APPEARANCE, value),
    screen: AppearanceScreen,
  });
}
