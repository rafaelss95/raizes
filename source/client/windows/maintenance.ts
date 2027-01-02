import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { takePlaceOf } from '#source/client/windows/register-screen';

const otherTabs = {
  [WindowName.BACKUPS]: WindowName.FAILURES,
  [WindowName.FAILURES]: WindowName.BACKUPS,
} satisfies Record<MaintenanceTab, MaintenanceTab>;

export function openMaintenance(tab: MaintenanceTab): void {
  const other = otherTabs[tab];
  if (openWindows().has(other)) {
    takePlaceOf(tab, other);
  }
  showWindow(tab, '');
}

export function turnToMaintenance(tab: MaintenanceTab, shown: MaintenanceTab): void {
  if (tab === shown) {
    return;
  }
  switch (tab) {
    case WindowName.BACKUPS:
      pageAction('openBackups')();
      break;
    case WindowName.FAILURES:
      pageAction('openFailures')();
      break;
  }
}

export type MaintenanceTab = WindowName.BACKUPS | WindowName.FAILURES;
