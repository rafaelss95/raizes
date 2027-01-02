import type { ReactNode } from 'react';
import '#source/client/design-system/chip-button.css';

export enum ChipSize {
  LARGE = 'large',
  SMALL = 'small',
}

export function ChipButton(props: ChipButtonProps): ReactNode {
  return (
    <button
      className="chip chip-button"
      data-part={props.part}
      data-size={props.size ?? ChipSize.SMALL}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
    </button>
  );
}

type ChipButtonProps = {
  children: ReactNode;
  onPress: () => void;
  part?: string | undefined;
  size?: ChipSize | undefined;
};
