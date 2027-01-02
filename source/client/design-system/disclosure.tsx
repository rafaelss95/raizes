import type { ReactNode } from 'react';
import '#source/client/design-system/disclosure.css';

export enum DisclosureLook {
  LINK = 'link',
  MORE = 'more',
  QUIET = 'quiet',
}

export function Disclosure(props: DisclosureProps): ReactNode {
  return (
    <details className="disclosure" data-look={props.look} data-part={props.part}>
      <summary className="disclosure-title">{props.title}</summary>
      {props.children}
    </details>
  );
}

type DisclosureProps = {
  children: ReactNode;
  look: DisclosureLook;
  part?: string | undefined;
  title: string;
};
