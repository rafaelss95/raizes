import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { StartScreen } from '#source/client/features/start-picker/start-screen';
import { welcomeVisitor } from '#source/client/tour/tour-memory';
import { registerScreen } from '#source/client/windows/register-screen';

export function startStartPicker(): void {
  registerPageActions({ openStartPicker: () => showWindow(WindowName.VIEW_AS, '') });
  registerScreen({ afterClose: welcomeVisitor, name: WindowName.VIEW_AS, screen: StartScreen });
}
