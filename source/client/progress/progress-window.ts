import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ProgressScreen } from '#source/client/features/progress/progress-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startProgress(): void {
  registerPageActions({
    openProgress: (distance = '') => showWindow(WindowName.PROGRESS, distance),
  });
  registerScreen({ name: WindowName.PROGRESS, screen: ProgressScreen });
}
