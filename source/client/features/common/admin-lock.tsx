import type { ReactNode } from 'react';
import { currentPermissions } from '#source/client/access/access-role';
import { badgeText } from '#source/client/access/admin-badge';
import { NamedIcon } from '#source/client/design-system/badge';
import { LockIcon } from '#source/client/design-system/icon';
import { hasManagement } from '#source/infrastructure/profile-permissions';

export function AdminLock({ isOwnerOnly }: AdminLockProps): ReactNode {
  return hasManagement(currentPermissions()) ? (
    <NamedIcon icon={LockIcon} label={badgeText(isOwnerOnly)} />
  ) : null;
}

type AdminLockProps = { isOwnerOnly?: boolean | undefined };
