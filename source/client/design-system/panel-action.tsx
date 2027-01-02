import type { ReactNode } from 'react';
import '#source/client/design-system/panel-action.css';

export enum ActionSide {
  END = 'end',
  START = 'start',
}

export function PanelAction(props: PanelActionProps): ReactNode {
  return (
    <button
      className="panel-action"
      data-side={props.side}
      disabled={props.isDisabled}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
    </button>
  );
}

type PanelActionProps = {
  children: ReactNode;
  isDisabled?: boolean | undefined;
  onPress: () => void;
  side: ActionSide;
};
