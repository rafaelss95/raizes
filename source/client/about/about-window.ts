import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AboutScreen } from '#source/client/features/about/about-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startAbout(): void {
  registerPageActions({ openAbout: (value = '') => showWindow(WindowName.ABOUT, value) });
  registerScreen({ name: WindowName.ABOUT, screen: AboutScreen });
}
