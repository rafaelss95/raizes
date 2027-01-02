import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export function OutsideLink(props: OutsideLinkProps): ReactNode {
  return (
    <a className="source-link" href={props.address} rel="noopener" target="_blank">
      {props.children}
    </a>
  );
}

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <Pressable className="source-link" onPress={props.onPress} part="text-link">
      {props.children}
    </Pressable>
  );
}

type OutsideLinkProps = { address: string; children: string };

type TextLinkProps = { children: ReactNode; onPress: () => void };
