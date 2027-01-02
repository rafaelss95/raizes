import type { ReactNode } from 'react';
import type { MaintenanceTab } from '#source/client/windows/maintenance';
import { WindowName } from '#source/client/app/open-windows';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { PageWindow } from '#source/client/features/common/page-window';
import { pageCopy } from '#source/client/texts/page-texts';
import { turnToMaintenance } from '#source/client/windows/maintenance';

const tabs = [
  { label: pageCopy.copies, value: WindowName.BACKUPS },
  { label: pageCopy.failures, value: WindowName.FAILURES },
] as const;

export function MaintenanceWindow({ children, tab }: MaintenanceWindowProps): ReactNode {
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      isLive
      mark={<AdminBadge isOwnerOnly />}
      title={pageCopy.maintenance}
      top={
        <Tabs<MaintenanceTab>
          chosen={tab}
          label={pageCopy.maintenance}
          onChoose={(chosen) => turnToMaintenance(chosen, tab)}
          tabs={tabs}
        />
      }
    >
      {children}
    </PageWindow>
  );
}

type MaintenanceWindowProps = { children: ReactNode; tab: MaintenanceTab };
