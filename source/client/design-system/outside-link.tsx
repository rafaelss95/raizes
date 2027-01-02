import type { ReactNode } from 'react';

export enum OutsideLinkLook {
  JOURNAL = 'journal',
  SOURCE = 'source',
}

const lookClasses = {
  [OutsideLinkLook.JOURNAL]: 'journal-link',
  [OutsideLinkLook.SOURCE]: 'source-link',
} satisfies Record<OutsideLinkLook, string>;

export function OutsideLink(props: OutsideLinkProps): ReactNode {
  return (
    <a className={lookClasses[props.look]} href={props.address} rel="noopener" target="_blank">
      {props.children}
    </a>
  );
}

type OutsideLinkProps = { address: string; children: ReactNode; look: OutsideLinkLook };
