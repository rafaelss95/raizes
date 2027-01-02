import type { ReactNode } from 'react';
import type { Leading, TextSize, TextWeight } from '#source/client/design-system/typography';
import '#source/client/design-system/typography.css';
import '#source/client/design-system/text-button.css';

export function TextButton(props: TextButtonProps): ReactNode {
  return (
    <button
      className="text text-button"
      data-leading={props.leading}
      data-part={props.part}
      data-size={props.size}
      data-weight={props.weight}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
    </button>
  );
}

type TextButtonLook = {
  leading?: Leading | undefined;
  size?: TextSize | undefined;
  weight?: TextWeight | undefined;
};

type TextButtonPress = { children: ReactNode; onPress: () => void; part?: string | undefined };

type TextButtonProps = TextButtonLook & TextButtonPress;
