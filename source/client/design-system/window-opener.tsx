import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Pressable } from '#source/client/design-system/button';
import { ForwardIcon } from '#source/client/design-system/icon';

export function WindowOpener(props: WindowOpenerProps): ReactNode {
  return (
    <Pressable className="window-opener" onPress={props.onPress} part="window-opener">
      <span aria-hidden="true" className="window-opener-icon">
        <props.icon />
      </span>
      <span className="window-opener-text">{props.children}</span>
      <span aria-hidden="true" className="window-opener-arrow">
        <ForwardIcon />
      </span>
    </Pressable>
  );
}

type WindowOpenerProps = { children: ReactNode; icon: IconComponent; onPress: () => void };
