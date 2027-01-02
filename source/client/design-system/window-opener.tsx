import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { ForwardIcon } from '#source/client/design-system/icon';

export function WindowOpener(props: WindowOpenerProps): ReactNode {
  return (
    <button
      className="window-opener"
      data-part="window-opener"
      onClick={props.onPress}
      type="button"
    >
      <span aria-hidden="true" className="window-opener-icon">
        <props.icon />
      </span>
      <span className="window-opener-text">{props.children}</span>
      <span aria-hidden="true" className="window-opener-arrow">
        <ForwardIcon />
      </span>
    </button>
  );
}

type WindowOpenerProps = { children: ReactNode; icon: IconComponent; onPress: () => void };
