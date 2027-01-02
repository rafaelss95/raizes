import type { ReactNode } from 'react';

export function DetailLine(props: DetailLineProps): ReactNode {
  return (
    <div className="detail-line" data-part="detail-line">
      <div className="detail-label">{props.label}</div>
      <div className="detail-value">{props.children}</div>
    </div>
  );
}

type DetailLineProps = { children: ReactNode; label: ReactNode };
