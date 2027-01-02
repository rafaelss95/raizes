import type { ReactNode } from 'react';
import '#source/client/design-system/live-region.css';

export function LiveRegion(props: LiveRegionProps): ReactNode {
  return (
    <div aria-live="polite" className="live-region">
      {props.children}
    </div>
  );
}

type LiveRegionProps = { children: ReactNode };
