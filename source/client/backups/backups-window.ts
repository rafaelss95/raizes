import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { BackupsScreen } from '#source/client/features/maintenance/backups-screen';
import { openMaintenance } from '#source/client/windows/maintenance';
import { registerScreen } from '#source/client/windows/register-screen';

export function startBackups(): void {
  registerPageActions({ openBackups: () => openMaintenance(WindowName.BACKUPS) });
  registerScreen({ name: WindowName.BACKUPS, screen: BackupsScreen });
}
