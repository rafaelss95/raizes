import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/spoken-text.css';

export function Badge(props: BadgeProps): ReactNode {
  return (
    <span className="admin-badge" data-part={props.part}>
      <props.icon />
      {props.children}
    </span>
  );
}

export function NamedIcon(props: NamedIconProps): ReactNode {
  return (
    <span className="admin-lock">
      <props.icon />
      <span className="spoken-text">{props.label}</span>
    </span>
  );
}

type BadgeProps = { children: ReactNode; icon: IconComponent; part?: string | undefined };

type NamedIconProps = { icon: IconComponent; label: string };
