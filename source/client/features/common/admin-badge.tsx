import type { ReactNode } from 'react';
import { currentPermissions, roleStore } from '#source/client/access/access-role';
import { badgeText } from '#source/client/access/admin-badge';
import { useStore } from '#source/client/app/use-store';
import { Badge } from '#source/client/design-system/badge';
import { LockIcon } from '#source/client/design-system/icon';
import { hasManagement } from '#source/infrastructure/profile-permissions';

export function AdminBadge({ isOwnerOnly }: AdminBadgeProps): ReactNode {
  useStore(roleStore);
  return hasManagement(currentPermissions()) ? (
    <Badge icon={LockIcon} part="admin-badge">
      {badgeText(isOwnerOnly)}
    </Badge>
  ) : null;
}

type AdminBadgeProps = { isOwnerOnly?: boolean | undefined };
