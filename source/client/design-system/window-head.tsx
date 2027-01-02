import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import type { WindowFrame } from '#source/client/design-system/window-frame';
import { IconButton } from '#source/client/design-system/button';
import { BackIcon, CloseIcon } from '#source/client/design-system/icon';

const pressedTitle = <span />;

export function WindowHead({ frame, head }: WindowHeadProps): ReactNode {
  const { back, mark } = head;
  const title = <WindowTitle head={head} />;
  return (
    <div className="window-head">
      {back == null ? null : (
        <button
          aria-label={back.label}
          className="suggestions-back"
          data-part="back"
          onClick={() => back.onPress()}
          type="button"
        >
          <BackIcon />
        </button>
      )}
      {mark == null ? (
        title
      ) : (
        <div className="marked-head">
          {title}
          {mark}
        </div>
      )}
      {head.aside}
      <IconButton
        icon={CloseIcon}
        label={head.closeLabel}
        onPress={() => frame.onClose()}
        part="close"
      />
    </div>
  );
}

function WindowTitle({ head: { onTitlePress, title } }: WindowTitleProps): ReactNode {
  return onTitlePress == null ? (
    <Dialog.Title className="window-title">{title}</Dialog.Title>
  ) : (
    <button
      className="suggestions-back"
      data-part="back"
      onClick={() => onTitlePress()}
      type="button"
    >
      <BackIcon />
      <Dialog.Title render={pressedTitle}>{title}</Dialog.Title>
    </button>
  );
}

type WindowBack = { label: string; onPress: () => void };

export type WindowHeadParts = {
  aside?: ReactNode;
  back?: WindowBack | undefined;
  closeLabel: string;
  mark?: ReactNode;
  onTitlePress?: (() => void) | undefined;
  title: string;
};

type WindowHeadProps = { frame: WindowFrame; head: WindowHeadParts };

type WindowTitleProps = { head: WindowHeadParts };
