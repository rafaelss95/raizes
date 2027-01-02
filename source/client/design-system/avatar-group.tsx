import type { ReactNode } from 'react';
import '#source/client/design-system/avatar-group.css';

export function AvatarGroup(props: AvatarGroupProps): ReactNode {
  return <div className="avatar-group">{props.children}</div>;
}

type AvatarGroupProps = { children: ReactNode };
