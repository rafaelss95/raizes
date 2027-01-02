import type { ReactNode } from 'react';

export function LiveRegion(props: LiveRegionProps): ReactNode {
  return <div aria-live="polite">{props.children}</div>;
}

type LiveRegionProps = { children: ReactNode };
