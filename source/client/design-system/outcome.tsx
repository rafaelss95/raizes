import type { ReactNode } from 'react';
import '#source/client/design-system/outcome.css';

export function Outcome(props: OutcomeProps): ReactNode {
  return (
    <div className="outcome" data-part="outcome">
      {props.children}
    </div>
  );
}

type OutcomeProps = { children: ReactNode };
