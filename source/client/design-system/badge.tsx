import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';

export function Badge(props: BadgeProps): ReactNode {
  return (
    <span className="admin-badge" data-part={props.part}>
      <props.icon />
      {props.children}
    </span>
  );
}

type BadgeProps = { children: ReactNode; icon: IconComponent; part?: string | undefined };
