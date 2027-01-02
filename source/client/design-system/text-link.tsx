import type { ReactNode } from 'react';

export function OutsideLink(props: OutsideLinkProps): ReactNode {
  return (
    <a className="source-link" href={props.address} rel="noopener" target="_blank">
      {props.children}
    </a>
  );
}

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <button className="source-link" data-part="text-link" onClick={props.onPress} type="button">
      {props.children}
    </button>
  );
}

type OutsideLinkProps = { address: string; children: string };

type TextLinkProps = { children: ReactNode; onPress: () => void };
