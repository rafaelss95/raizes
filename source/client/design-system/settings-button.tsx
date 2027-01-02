import type { ReactNode } from 'react';
import { ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { BackIcon, CloseIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/settings.css';

export enum IconButtonLook {
  BACK = 'back',
  CLOSE = 'close',
}

export function SettingsButton(props: SettingsButtonProps): ReactNode {
  return (
    <button
      className="settings-button"
      data-tone={props.look ?? ButtonLook.PLAIN}
      disabled={props.isDisabled}
      form={props.formId}
      onClick={props.onPress}
      type={props.formId == null ? ButtonKind.BUTTON : ButtonKind.SUBMIT}
    >
      {props.children}
    </button>
  );
}

export function SettingsIconButton({ label, look, onPress }: SettingsIconButtonProps): ReactNode {
  switch (look) {
    case IconButtonLook.BACK:
      return (
        <button
          aria-label={label}
          className="settings-back"
          data-part="back"
          onClick={() => onPress()}
          type="button"
        >
          <BackIcon />
        </button>
      );
    case IconButtonLook.CLOSE:
      return (
        <button
          aria-label={label}
          className="settings-button"
          data-label={label}
          data-part="close"
          data-shape="square"
          data-tone="plain"
          onClick={() => onPress()}
          type="button"
        >
          <CloseIcon />
        </button>
      );
  }
}

type SettingsButtonProps = {
  children: ReactNode;
  formId?: string | undefined;
  isDisabled?: boolean | undefined;
  look?: ButtonLook | undefined;
  onPress?: (() => void) | undefined;
};

type SettingsIconButtonProps = { label: string; look: IconButtonLook; onPress: () => void };
