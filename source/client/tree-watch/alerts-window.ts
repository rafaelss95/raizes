import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AlertsScreen } from '#source/client/features/tree-watch/alerts-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startAlerts(): void {
  registerPageActions({ openAlerts: () => showWindow(WindowName.ALERTS, '') });
  registerScreen({ name: WindowName.ALERTS, screen: AlertsScreen });
}
