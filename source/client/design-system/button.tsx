import type { ReactNode, Ref } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/button.css';

export enum ButtonLook {
  DANGER = 'danger',
  MARKED = 'marked',
  PLAIN = 'plain',
  PRIMARY = 'primary',
}

export enum ButtonKind {
  BUTTON = 'button',
  SUBMIT = 'submit',
}

export enum ButtonSize {
  LARGE = 'large',
  ROOMY = 'roomy',
  TALL = 'tall',
  USUAL = 'usual',
}

export enum ButtonRowLook {
  EVEN = 'even',
  SPLIT = 'split',
}

export const ICON_BUTTON_CLASS = 'button button-icon';
export const lookClasses = {
  [ButtonLook.DANGER]: 'button danger',
  [ButtonLook.MARKED]: 'button button-marked',
  [ButtonLook.PLAIN]: 'button',
  [ButtonLook.PRIMARY]: 'button primary',
} satisfies Record<ButtonLook, string>;

export function Button(props: ButtonProps): ReactNode {
  return (
    <button
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={lookClasses[props.look ?? ButtonLook.PLAIN]}
      data-menu-target={props.menuTarget}
      data-part={props.part}
      data-size={props.size ?? ButtonSize.USUAL}
      disabled={props.isDisabled}
      form={props.formId}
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
    <IconPressable
      className={ICON_BUTTON_CLASS}
      isDisabled={props.isDisabled}
      label={props.label}
      onPress={props.onPress}
      part={props.part}
    >
      <props.icon />
    </IconPressable>
  );
}

export function IconPressable(props: IconPressableProps): ReactNode {
  return (
    <button
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      className={props.className}
      data-label={props.label}
      data-part={props.part}
      disabled={props.isDisabled}
      onClick={props.onPress}
      ref={props.ref}
      type="button"
    >
      {props.children}
    </button>
  );
}

export function ButtonRow(props: ButtonRowProps): ReactNode {
  return (
    <div className={props.look == null ? 'button-row' : 'button-line'} data-look={props.look}>
      {props.children}
    </div>
  );
}

export function Pressable(props: PressableProps): ReactNode {
  return (
    <button
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={props.className}
      data-menu-target={props.menuTarget}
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
  label?: string | undefined;
  look?: ButtonLook | undefined;
  size?: ButtonSize | undefined;
};

type ButtonForm = { formId?: string | undefined; menuTarget?: string | undefined };

type ButtonPress = {
  isDisabled?: boolean | undefined;
  onPress?: (() => void) | undefined;
  part?: string | undefined;
};

type ButtonProps = ButtonContent & ButtonForm & ButtonPress;

type ButtonRowProps = { children: ReactNode; look?: ButtonRowLook | undefined };

type IconButtonProps = ButtonPress & IconContent;

type IconContent = { icon: IconComponent; label: string };

type IconPressableParts = {
  children: ReactNode;
  className: string;
  isExpanded?: boolean | undefined;
  label: string;
  ref?: Ref<HTMLButtonElement> | undefined;
};

type IconPressableProps = ButtonPress & IconPressableParts;

type PressableProps = {
  children: ReactNode;
  className: string;
  isExpanded?: boolean | undefined;
  isPressed?: boolean | undefined;
  label?: string | undefined;
  menuTarget?: string | undefined;
  onPress: () => void;
  part?: string | undefined;
};

type SidePressableProps = { children: ReactNode; className: string; onPress: () => void };
