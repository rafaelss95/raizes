import type { MouseEvent, ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useRef } from 'react';
import type { WindowFrame } from '#source/client/design-system/window-frame';
import type { WindowHeadParts } from '#source/client/design-system/window-head';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useMotionReduced, useSmallScreen } from '#source/client/design-system/use-screen';
import { WindowBody, WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import { WindowHead } from '#source/client/design-system/window-head';
import { largeScreenMove, smallScreenMove } from '#source/client/design-system/window-motion';
import '#source/client/design-system/window.css';

export enum WindowFocus {
  FREE = 'free',
  HELD = 'held',
}

export enum WindowHeight {
  CONTENT = 'content',
  STEADY = 'steady',
  TALL = 'tall',
}

export enum WindowLayer {
  ABOVE = 'above',
  TOP = 'top',
  USUAL = 'usual',
}

export enum WindowTop {
  CHOICES = 'choices',
  TABS = 'tabs',
  TOOLS = 'tools',
}

export enum WindowWidth {
  LARGE = 'large',
  USUAL = 'usual',
  WIDE = 'wide',
}

const focusModes = {
  [WindowFocus.FREE]: false,
  [WindowFocus.HELD]: 'trap-focus',
} as const satisfies Record<WindowFocus, boolean | 'trap-focus'>;
const topClasses = {
  [WindowTop.CHOICES]: 'window-choices',
  [WindowTop.TABS]: 'sheet-tabs',
  [WindowTop.TOOLS]: 'people-tools',
} satisfies Record<WindowTop, string>;
const ESCAPE_REASON = 'escape-key';
const stillMove = { duration: 0 };
const fade = { duration: 0.24, ease: gentleEasing } as const;
const rise = { duration: 0.32, ease: smoothEasing } as const;

export function Window(props: WindowProps): ReactNode {
  const frame = useWindowFrame();
  return (
    <Dialog.Root
      disablePointerDismissal
      modal={focusModes[props.focus ?? WindowFocus.FREE]}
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
  const { height = WindowHeight.CONTENT, layer = WindowLayer.USUAL } = window;
  const popup = useStyleProperties<HTMLDivElement>({ '--window-order': String(frame.order) });
  const opener = useRef(document.activeElement);
  const isStill = useMotionReduced() || frame.isInstant;
  return (
    <Dialog.Popup
      aria-modal="true"
      className="family-window list-window suggestion-modal"
      data-element={`${frame.name}-modal`}
      data-height={height}
      data-layer={layer}
      data-screen
      data-width={window.width ?? WindowWidth.USUAL}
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
      <WindowBox frame={frame} isStill={isStill} window={window} />
    </Dialog.Popup>
  );
}

function WindowBox({ frame, isStill, window }: WindowBoxProps): ReactNode {
  const { cover = false, foot, listKey = '', top, topLook = WindowTop.TABS } = window;
  const move = useSmallScreen() ? smallScreenMove : largeScreenMove;
  const start = { transform: move.start };
  const isCovered = cover != null && cover !== false;
  const shownValue = cover === false ? frame.value : '';
  return (
    <Moving
      animate={{ transform: move.rest }}
      className="list-box suggestion-box"
      exit={start}
      initial={isStill ? false : start}
      transition={isStill ? stillMove : rise}
    >
      <WindowHead frame={frame} head={window} isCovered={isCovered} />
      {top == null ? null : <div className={topClasses[topLook]}>{top}</div>}
      <WindowBody isCovered={isCovered} isLive={window.isLive} value={`${shownValue} ${listKey}`}>
        {window.children}
      </WindowBody>
      <WindowFoot isCovered={isCovered}>{foot}</WindowFoot>
      {cover}
    </Moving>
  );
}

function returnedFocus(popup: HTMLElement | null, opener: Element | null): HTMLElement | boolean {
  const { activeElement, body } = document;
  const isFocusFree =
    activeElement == null || activeElement === body || popup?.contains(activeElement) !== false;
  return isFocusFree && opener instanceof HTMLElement && opener.isConnected ? opener : isFocusFree;
}

function WindowFoot({ children, isCovered }: WindowFootProps): ReactNode {
  return children == null ? null : (
    <div className="sheet-foot" inert={isCovered}>
      {children}
    </div>
  );
}

type FramedWindowProps = { frame: WindowFrame; window: WindowProps };

type StillProps = { isStill: boolean };

type WindowBoxProps = FramedWindowProps & StillProps;

type WindowFootProps = { children: ReactNode; isCovered: boolean };

type WindowParts = {
  children: ReactNode;
  cover?: ReactNode;
  focus?: WindowFocus | undefined;
  foot?: ReactNode;
  height?: WindowHeight | undefined;
  isLive?: boolean | undefined;
  layer?: WindowLayer | undefined;
  listKey?: string | undefined;
  top?: ReactNode;
  topLook?: WindowTop | undefined;
  width?: WindowWidth | undefined;
};

export type WindowProps = WindowHeadParts & WindowParts;
