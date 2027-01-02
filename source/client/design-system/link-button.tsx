import type { ReactNode } from 'react';
import '#source/client/design-system/button.css';
import '#source/client/design-system/link-button.css';
import { ButtonLook, ButtonSize } from '#source/client/design-system/button';

export enum LinkTarget {
  HERE = 'here',
  NEW_TAB = 'new-tab',
}

const lookClasses = {
  [ButtonLook.DANGER]: 'button danger link-button',
  [ButtonLook.MARKED]: 'button button-marked link-button',
  [ButtonLook.PLAIN]: 'button link-button',
  [ButtonLook.PRIMARY]: 'button link-button primary',
} satisfies Record<ButtonLook, string>;

export function LinkButton(props: LinkButtonProps): ReactNode {
  const isNewTab = props.target === LinkTarget.NEW_TAB;
  return (
    <a
      className={lookClasses[props.look ?? ButtonLook.PLAIN]}
      data-size={props.size ?? ButtonSize.USUAL}
      href={props.address}
      rel={isNewTab ? 'noopener noreferrer' : undefined}
      target={isNewTab ? '_blank' : undefined}
    >
      {props.children}
    </a>
  );
}

type LinkButtonProps = {
  address: string;
  children: ReactNode;
  look?: ButtonLook | undefined;
  size?: ButtonSize | undefined;
  target?: LinkTarget | undefined;
};
