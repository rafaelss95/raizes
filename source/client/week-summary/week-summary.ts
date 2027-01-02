import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { WeekSummaryScreen } from '#source/client/features/week-summary/week-summary-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startWeekSummary(): void {
  registerPageActions({ openWeekSummary: () => showWindow(WindowName.WEEK_SUMMARY, '') });
  registerScreen({ name: WindowName.WEEK_SUMMARY, screen: WeekSummaryScreen });
}
