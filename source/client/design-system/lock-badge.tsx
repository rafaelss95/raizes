import type { ReactNode } from 'react';
import { LockIcon } from '#source/client/design-system/icon';

export function LockBadge(props: LockBadgeProps): ReactNode {
  return (
    <span className="admin-badge" data-part={props.part}>
      <LockIcon size={13} />
      {props.text}
    </span>
  );
}

type LockBadgeProps = { part?: string | undefined; text: string };
