import type { ReactNode } from 'react';
import '#source/client/design-system/centered-body.css';

export function CenteredBody(props: CenteredBodyProps): ReactNode {
  return <div className="centered-body">{props.children}</div>;
}

type CenteredBodyProps = { children: ReactNode };
