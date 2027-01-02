import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { HistoryScreen } from '#source/client/features/tree-changes/history-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startHistory(): void {
  registerPageActions({ openHistory: () => showWindow(WindowName.HISTORY, '') });
  registerScreen({ name: WindowName.HISTORY, screen: HistoryScreen });
}
