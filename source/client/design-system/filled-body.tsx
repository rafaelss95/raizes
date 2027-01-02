import type { ReactNode } from 'react';
import '#source/client/design-system/filled-body.css';

export function FilledBody(props: FilledBodyProps): ReactNode {
  return <div className="filled-body">{props.children}</div>;
}

type FilledBodyProps = { children: ReactNode };
