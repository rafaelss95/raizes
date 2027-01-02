import type { ReactNode } from 'react';

export function MoreFold(props: MoreFoldProps): ReactNode {
  return (
    <details data-part="more-fold">
      <summary className="more-toggle">{props.label}</summary>
      {props.children}
    </details>
  );
}

type MoreFoldProps = { children: ReactNode; label: string };
