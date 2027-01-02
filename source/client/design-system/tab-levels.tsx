import type { ReactNode } from 'react';
import '#source/client/design-system/tab-levels.css';

export function TabLevels(props: TabLevelsProps): ReactNode {
  return <div className="tab-levels">{props.children}</div>;
}

type TabLevelsProps = { children: ReactNode };
