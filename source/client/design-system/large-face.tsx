import type { ReactNode } from 'react';
import '#source/client/design-system/large-face.css';

export function LargeFace(props: LargeFaceProps): ReactNode {
  return <div className="large-face">{props.children}</div>;
}

type LargeFaceProps = { children: ReactNode };
