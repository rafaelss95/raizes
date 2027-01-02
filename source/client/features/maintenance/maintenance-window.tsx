import type { ReactNode } from 'react';
import type { MaintenanceTab } from '#source/client/windows/maintenance';
import { WindowName } from '#source/client/app/open-windows';
import { LiveRegion } from '#source/client/design-system/live-region';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { AdminBadge, AdminBadgeReach } from '#source/client/features/common/admin-badge';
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
      mark={<AdminBadge reach={AdminBadgeReach.OWNER} />}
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
      <LiveRegion>{children}</LiveRegion>
    </PageWindow>
  );
}

type MaintenanceWindowProps = { children: ReactNode; tab: MaintenanceTab };
