import type { KeyboardEvent, MouseEvent, PointerEvent, ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useId, useLayoutEffect, useRef } from 'react';
import type { WindowFrame } from '#source/client/design-system/window-frame';
import { IconButtonLook, SettingsIconButton } from '#source/client/design-system/settings-button';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import '#source/client/design-system/settings.css';

export enum StatusTone {
  FAILURE = 'failure',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

const ESCAPE_KEY = 'Escape';
const ESCAPE_REASON = 'escape-key';

export function SettingsWindow(props: SettingsWindowProps): ReactNode {
  const frame = useWindowFrame();
  return (
    <Dialog.Root
      disablePointerDismissal
      modal="trap-focus"
      onOpenChange={(_isOpen, change) => {
        change.allowPropagation();
        change.cancel();
        if (change.reason !== ESCAPE_REASON || !change.event.defaultPrevented) {
          frame.onClose();
        }
      }}
      open
    >
      <WindowPlace>
        <SettingsLayer frame={frame} window={props} />
      </WindowPlace>
    </Dialog.Root>
  );
}

function SettingsLayer({ frame, window }: FramedSettingsProps): ReactNode {
  const press = useOutsidePress(() => frame.onClose());
  const layer = useStyleProperties<HTMLDivElement>({ '--window-order': String(frame.order) });
  const title = useRef<HTMLHeadingElement>(null);
  const statusId = useId();
  return (
    <Dialog.Popup
      aria-describedby={statusId}
      aria-modal="true"
      className="settings-window"
      data-busy={window.isBusy ? '' : undefined}
      data-screen
      initialFocus={layer}
      onClick={press.handleClick}
      onKeyDown={keepKeyInside}
      onPointerDown={press.handlePointerDown}
      ref={layer}
    >
      <div aria-busy={window.isBusy} className="settings-box">
        <SettingsHead frame={frame} title={title} window={window} />
        <p
          aria-live="polite"
          className="settings-status"
          data-part="status"
          data-tone={window.status.tone}
          id={statusId}
        >
          {window.status.text}
        </p>
        <SettingsBody place={window.place} title={title}>
          {window.children}
        </SettingsBody>
        <div className="settings-foot">{window.foot}</div>
      </div>
    </Dialog.Popup>
  );
}

function SettingsHead({ frame, title, window }: SettingsHeadProps): ReactNode {
  const { back } = window;
  return (
    <div className="settings-head">
      <div className="settings-heading">
        {back == null ? null : (
          <SettingsIconButton
            label={back.label}
            look={IconButtonLook.BACK}
            onPress={() => back.onPress()}
          />
        )}
        <Dialog.Title className="settings-title" ref={title} tabIndex={-1}>
          {window.title}
        </Dialog.Title>
        {window.mark}
      </div>
      <SettingsIconButton
        label={window.closeLabel}
        look={IconButtonLook.CLOSE}
        onPress={() => frame.onClose()}
      />
    </div>
  );
}

function SettingsBody({ children, place, title }: SettingsBodyProps): ReactNode {
  const body = useRef<HTMLDivElement>(null);
  const shownPlace = useRef(place);
  useLayoutEffect(() => {
    if (shownPlace.current === place) {
      return;
    }
    shownPlace.current = place;
    if (body.current != null) {
      body.current.scrollTop = 0;
    }
    title.current?.focus();
  }, [place, title]);
  return (
    <div className="settings-body" data-part="window-body" data-scroll-area="" ref={body}>
      {children}
    </div>
  );
}

export function SettingsQuestion(props: SettingsQuestionProps): ReactNode {
  const press = useOutsidePress(props.onCancel);
  const cancelButton = useRef<HTMLButtonElement>(null);
  return (
    <Dialog.Root
      disablePointerDismissal
      modal="trap-focus"
      onOpenChange={() => props.onCancel()}
      open
    >
      <Dialog.Portal>
        <Dialog.Popup
          aria-modal="true"
          className="settings-window"
          data-look="question"
          initialFocus={cancelButton}
          onClick={press.handleClick}
          onPointerDown={press.handlePointerDown}
          role="alertdialog"
        >
          <div className="settings-box" data-look="question">
            <Dialog.Title className="settings-title">{props.title}</Dialog.Title>
            <Dialog.Description className="settings-note">{props.text}</Dialog.Description>
            <div className="button-row">
              <button
                className="settings-button"
                data-tone="danger"
                onClick={() => props.onConfirm()}
                type="button"
              >
                {props.confirmLabel}
              </button>
              <button
                className="settings-button"
                data-tone="plain"
                onClick={() => props.onCancel()}
                ref={cancelButton}
                type="button"
              >
                {props.cancelLabel}
              </button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function keepKeyInside(event: KeyboardEvent): void {
  if (event.key !== ESCAPE_KEY) {
    event.stopPropagation();
  }
}

function useOutsidePress(onPress: () => void): OutsidePress {
  const isPressInside = useRef(false);
  return {
    handleClick: ({ currentTarget, target }): void => {
      if (target === currentTarget && !isPressInside.current) {
        onPress();
      }
      isPressInside.current = false;
    },
    handlePointerDown: ({ currentTarget, target }): void => {
      isPressInside.current = target !== currentTarget;
    },
  };
}

type FramedSettingsProps = { frame: WindowFrame; window: SettingsWindowProps };

type OutsidePress = {
  handleClick: (event: MouseEvent) => void;
  handlePointerDown: (event: PointerEvent) => void;
};

type SettingsBack = { label: string; onPress: () => void };

type SettingsBodyProps = SettingsPlace & SettingsTitle;

type SettingsHeadProps = FramedSettingsProps & SettingsTitle;

type SettingsPlace = { children: ReactNode; place: string };

type SettingsQuestionProps = {
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  text: string;
  title: string;
};

type SettingsStatus = { text: string; tone: StatusTone };

type SettingsTitle = { title: RefObject<HTMLHeadingElement | null> };

type SettingsWindowProps = {
  back?: SettingsBack | undefined;
  children: ReactNode;
  closeLabel: string;
  foot?: ReactNode;
  isBusy: boolean;
  mark?: ReactNode;
  place: string;
  status: SettingsStatus;
  title: string;
};
