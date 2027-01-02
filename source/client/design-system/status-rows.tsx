import type { ReactNode } from 'react';
import '#source/client/design-system/status-rows.css';

function StatusRow({ name, reason, status }: StatusRowProps): ReactNode {
  return (
    <li className="to-confirm-item">
      <span>{name}</span> <span className="to-confirm-status">{status}</span>
      {reason == null ? null : <span className="link-reason to-confirm-reason">{reason}</span>}
    </li>
  );
}

function StatusRowsRoot(props: StatusRowsProps): ReactNode {
  return <ul className="to-confirm">{props.children}</ul>;
}

export const StatusRows = { Root: StatusRowsRoot, Row: StatusRow } as const;

type StatusRowProps = { name: ReactNode; reason: ReactNode; status: ReactNode };

type StatusRowsProps = { children: ReactNode };
