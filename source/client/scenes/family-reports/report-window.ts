import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ReportScreen } from '#source/client/features/family-reports/report-screen';
import {
  canOpenReport,
  openedReport,
  reportAddress,
} from '#source/client/scenes/family-reports/opened-report';
import { registerScreen } from '#source/client/windows/register-screen';

export function startReports(): void {
  registerPageActions({ openReport: (address = '') => showWindow(WindowName.REPORT, address) });
  registerScreen({
    canOpen: canOpenReport,
    name: WindowName.REPORT,
    screen: ReportScreen,
    shownValue: (address) => reportAddress(openedReport(address)),
  });
}
