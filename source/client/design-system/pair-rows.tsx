import type { ReactNode } from 'react';
import '#source/client/design-system/pair-rows.css';

function PairRow(props: PairRowsProps): ReactNode {
  return <li className="godparent-group">{props.children}</li>;
}

function PairRowsRoot(props: PairRowsProps): ReactNode {
  return <ul className="godparents">{props.children}</ul>;
}

function SingleRow(props: PairRowsProps): ReactNode {
  return <li>{props.children}</li>;
}

export const PairRows = { Alone: SingleRow, Root: PairRowsRoot, Row: PairRow } as const;

type PairRowsProps = { children: ReactNode };
