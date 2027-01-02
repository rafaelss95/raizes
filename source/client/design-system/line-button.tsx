import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export function LineButton(props: LineButtonProps): ReactNode {
  return (
    <Pressable className="journal-person" onPress={props.onPress}>
      {props.children}
    </Pressable>
  );
}

type LineButtonProps = { children: ReactNode; onPress: () => void };
