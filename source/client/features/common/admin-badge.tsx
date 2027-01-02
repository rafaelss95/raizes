import type { ReactNode } from 'react';
import { currentPermissions } from '#source/client/access/access-role';
import { badgeText } from '#source/client/access/admin-badge';
import { LockBadge } from '#source/client/design-system/lock-badge';
import { hasManagement } from '#source/infrastructure/profile-permissions';

export enum AdminBadgeReach {
  ALL = 'all',
  OWNER = 'owner',
}

export function AdminBadge({ reach = AdminBadgeReach.ALL }: AdminBadgeProps): ReactNode {
  return hasManagement(currentPermissions()) ? (
    <LockBadge part="admin-badge" text={badgeText(reach === AdminBadgeReach.OWNER)} />
  ) : null;
}

type AdminBadgeProps = { reach?: AdminBadgeReach };
