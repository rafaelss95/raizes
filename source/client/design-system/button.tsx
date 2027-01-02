import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';

export enum ButtonLook {
  DANGER = 'danger',
  PLAIN = 'plain',
  PRIMARY = 'primary',
}

export enum ButtonKind {
  BUTTON = 'button',
  SUBMIT = 'submit',
}

const lookClasses = {
  [ButtonLook.DANGER]: 'button danger',
  [ButtonLook.PLAIN]: 'button',
  [ButtonLook.PRIMARY]: 'button primary',
} satisfies Record<ButtonLook, string>;

export function Button(props: ButtonProps): ReactNode {
  return (
    <button
      aria-pressed={props.isPressed}
      className={lookClasses[props.look ?? ButtonLook.PLAIN]}
      data-part={props.part}
      disabled={props.isDisabled}
      onClick={props.onPress}
      type={props.kind ?? ButtonKind.BUTTON}
    >
      {props.icon == null ? null : <props.icon />}
      {props.children}
    </button>
  );
}

export function IconButton(props: IconButtonProps): ReactNode {
  return (
    <button
      aria-label={props.label}
      className="button button-icon"
      data-label={props.label}
      data-part={props.part}
      disabled={props.isDisabled}
      onClick={props.onPress}
      type="button"
    >
      <props.icon />
    </button>
  );
}

export function ButtonRow(props: ButtonRowProps): ReactNode {
  return <div className="button-row">{props.children}</div>;
}

export function Pressable(props: PressableProps): ReactNode {
  return (
    <button
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={props.className}
      data-part={props.part}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
    </button>
  );
}

export function SidePressable(props: SidePressableProps): ReactNode {
  return (
    <button
      className={props.className}
      onClick={(event) => {
        event.stopPropagation();
        props.onPress();
      }}
      onMouseUp={(event) => event.stopPropagation()}
      tabIndex={-1}
      type="button"
    >
      {props.children}
    </button>
  );
}

type ButtonContent = {
  children: ReactNode;
  icon?: IconComponent | undefined;
  isPressed?: boolean | undefined;
  kind?: ButtonKind | undefined;
  look?: ButtonLook | undefined;
};

type ButtonPress = {
  isDisabled?: boolean | undefined;
  onPress?: (() => void) | undefined;
  part?: string | undefined;
};

type ButtonProps = ButtonContent & ButtonPress;

type ButtonRowProps = { children: ReactNode };

type IconButtonProps = ButtonPress & IconContent;

type IconContent = { icon: IconComponent; label: string };

type PressableProps = {
  children: ReactNode;
  className: string;
  isExpanded?: boolean | undefined;
  isPressed?: boolean | undefined;
  label?: string | undefined;
  onPress: () => void;
  part?: string | undefined;
};

type SidePressableProps = { children: ReactNode; className: string; onPress: () => void };
