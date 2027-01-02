import type { MouseEvent, ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useRef } from 'react';
import type { WindowFrame } from '#source/client/design-system/window-frame';
import { IconButton } from '#source/client/design-system/button';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { BackIcon, CloseIcon } from '#source/client/design-system/icon';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useMotionReduced, useSmallScreen } from '#source/client/design-system/use-screen';
import { WindowBody, WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import { largeScreenMove, smallScreenMove } from '#source/client/design-system/window-motion';
import '#source/client/design-system/window.css';

export enum WindowHeight {
  CONTENT = 'content',
  STEADY = 'steady',
}

export enum WindowLayer {
  ABOVE = 'above',
  USUAL = 'usual',
}

export enum WindowTop {
  TABS = 'tabs',
  TOOLS = 'tools',
}

const topClasses = {
  [WindowTop.TABS]: 'sheet-tabs',
  [WindowTop.TOOLS]: 'people-tools',
} satisfies Record<WindowTop, string>;
const ESCAPE_REASON = 'escape-key';
const stillMove = { duration: 0 };
const pressedTitle = <span />;
const fade = { duration: 0.24, ease: gentleEasing } as const;
const rise = { duration: 0.32, ease: smoothEasing } as const;

export function Window(props: WindowProps): ReactNode {
  const frame = useWindowFrame();
  return (
    <Dialog.Root
      disablePointerDismissal
      modal={false}
      onOpenChange={(_isOpen, change) => {
        const isAnswered = change.reason === ESCAPE_REASON && change.event.defaultPrevented;
        change.allowPropagation();
        change.cancel();
        if (!isAnswered) {
          frame.onClose();
        }
      }}
      open={useIsPresent()}
    >
      <WindowPlace>
        <WindowPopup frame={frame} window={props} />
      </WindowPlace>
    </Dialog.Root>
  );
}

function WindowPopup({ frame, window }: FramedWindowProps): ReactNode {
  const popup = useStyleProperties<HTMLDivElement>({ '--window-order': String(frame.order) });
  const opener = useRef(document.activeElement);
  const isStill = useMotionReduced() || frame.isInstant;
  const move = useSmallScreen() ? smallScreenMove : largeScreenMove;
  const start = { transform: move.start };
  return (
    <Dialog.Popup
      aria-modal="true"
      className="family-window list-window suggestion-modal"
      data-element={`${frame.name}-modal`}
      data-height={window.height ?? WindowHeight.CONTENT}
      data-layer={window.layer}
      data-screen
      finalFocus={() => returnedFocus(popup.current, opener.current)}
      initialFocus={popup}
      onClick={(event: MouseEvent) => {
        if (event.target === event.currentTarget) {
          frame.onClose();
        }
      }}
      ref={popup}
      render={
        <Moving
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          initial={isStill ? false : { opacity: 0 }}
          transition={isStill ? stillMove : fade}
        />
      }
    >
      <Moving
        animate={{ transform: move.rest }}
        className="list-box suggestion-box"
        exit={start}
        initial={isStill ? false : start}
        transition={isStill ? stillMove : rise}
      >
        <WindowHead frame={frame} window={window} />
        <WindowTopBand window={window} />
        <WindowBody isLive={window.isLive} value={bodyKey(frame, window)}>
          {window.children}
        </WindowBody>
        {window.foot == null ? null : <div className="sheet-foot">{window.foot}</div>}
      </Moving>
    </Dialog.Popup>
  );
}

function bodyKey({ value }: WindowFrame, { listKey = '' }: WindowProps): string {
  return `${value} ${listKey}`;
}

function WindowTopBand({ window }: TopBandProps): ReactNode {
  return window.top == null ? null : (
    <div className={topClasses[window.topLook ?? WindowTop.TABS]}>{window.top}</div>
  );
}

function WindowHead({ frame, window }: FramedWindowProps): ReactNode {
  return (
    <div className="window-head">
      {window.back == null ? null : (
        <button
          aria-label={window.back.label}
          className="suggestions-back"
          data-part="back"
          onClick={() => window.back?.onPress()}
          type="button"
        >
          <BackIcon />
        </button>
      )}
      <WindowTitle window={window} />
      {window.aside}
      <IconButton
        icon={CloseIcon}
        label={window.closeLabel}
        onPress={() => frame.onClose()}
        part="close"
      />
    </div>
  );
}

function returnedFocus(popup: HTMLElement | null, opener: Element | null): HTMLElement | boolean {
  const { activeElement, body } = document;
  const isFocusFree =
    activeElement == null || activeElement === body || popup?.contains(activeElement) !== false;
  return isFocusFree && opener instanceof HTMLElement && opener.isConnected ? opener : isFocusFree;
}

function WindowTitle({ window: { onTitlePress, title } }: WindowTitleProps): ReactNode {
  return onTitlePress == null ? (
    <Dialog.Title className="window-title">{title}</Dialog.Title>
  ) : (
    <button className="suggestions-back" data-part="back" onClick={onTitlePress} type="button">
      <BackIcon />
      <Dialog.Title render={pressedTitle}>{title}</Dialog.Title>
    </button>
  );
}

type FramedWindowProps = { frame: WindowFrame; window: WindowProps };

type TopBandProps = { window: WindowProps };

type WindowBack = { label: string; onPress: () => void };

export type WindowProps = {
  aside?: ReactNode;
  back?: WindowBack | undefined;
  children: ReactNode;
  closeLabel: string;
  foot?: ReactNode;
  height?: WindowHeight | undefined;
  isLive?: boolean | undefined;
  layer?: WindowLayer | undefined;
  listKey?: string | undefined;
  onTitlePress?: (() => void) | undefined;
  title: string;
  top?: ReactNode;
  topLook?: WindowTop | undefined;
};

type WindowTitleProps = { window: WindowProps };
