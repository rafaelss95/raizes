import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AppearanceScreen } from '#source/client/features/appearance/appearance-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startAppearance(): void {
  registerPageActions({ openAppearance: () => showWindow(WindowName.APPEARANCE, '') });
  registerScreen({ name: WindowName.APPEARANCE, screen: AppearanceScreen });
}
