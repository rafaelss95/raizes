import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { FailuresScreen } from '#source/client/features/maintenance/failures-screen';
import { openMaintenance } from '#source/client/windows/maintenance';
import { registerScreen } from '#source/client/windows/register-screen';

export function startFailures(): void {
  registerPageActions({ openFailures: () => openMaintenance(WindowName.FAILURES) });
  registerScreen({ name: WindowName.FAILURES, screen: FailuresScreen });
}
