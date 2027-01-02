import type { ReactNode } from 'react';

export function OutsideLink(props: OutsideLinkProps): ReactNode {
  return (
    <a className="journal-link" href={props.address} rel="noopener" target="_blank">
      {props.children}
    </a>
  );
}

type OutsideLinkProps = { address: string; children: ReactNode };
