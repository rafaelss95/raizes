import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import type { WindowFrame } from '#source/client/design-system/window-frame';
import { IconButton } from '#source/client/design-system/button';
import { BackIcon, CloseIcon } from '#source/client/design-system/icon';

const pressedTitle = <span />;

export function WindowHead({ frame, head, isCovered }: WindowHeadProps): ReactNode {
  const { back } = head;
  return (
    <div className="window-head" inert={isCovered}>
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
      <TitleRow head={head} />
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

function TitleRow({ head }: WindowTitleProps): ReactNode {
  const title = <WindowTitle head={head} />;
  if (head.mark != null) {
    return (
      <div className="marked-head">
        {title}
        {head.mark}
      </div>
    );
  }
  return head.help == null ? (
    title
  ) : (
    <div className="label-row">
      {title}
      {head.help}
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
  help?: ReactNode;
  mark?: ReactNode;
  onTitlePress?: (() => void) | undefined;
  title: string;
};

type WindowHeadProps = {
  frame: WindowFrame;
  head: WindowHeadParts;
  isCovered?: boolean | undefined;
};

type WindowTitleProps = { head: WindowHeadParts };
