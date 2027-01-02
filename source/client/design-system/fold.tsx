import type { ReactNode } from 'react';

export function Fold(props: FoldProps): ReactNode {
  return (
    <details className="journal-fold" data-part="fold">
      <summary className="journal-fold-title">
        <span>
          <b>{props.title}</b>
          {props.hint == null ? null : <small className="journal-hint">{props.hint}</small>}
        </span>
      </summary>
      {props.children}
    </details>
  );
}

type FoldProps = { children: ReactNode; hint?: string | undefined; title: string };
