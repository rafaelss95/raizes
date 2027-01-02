import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <Pressable className="source-link" onPress={props.onPress} part="text-link">
      {props.children}
    </Pressable>
  );
}

type TextLinkProps = { children: ReactNode; onPress: () => void };
