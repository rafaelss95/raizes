import type { ReactNode } from 'react';
import '#source/client/design-system/choice-grid.css';

export function ChoiceGrid(props: ChoiceGridProps): ReactNode {
  return <div className="choice-grid">{props.children}</div>;
}

type ChoiceGridProps = { children: ReactNode };
