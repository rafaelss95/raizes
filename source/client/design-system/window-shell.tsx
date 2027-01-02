import type { MouseEvent, ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useLayoutEffect, useRef } from 'react';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced, useSmallScreen } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import { largeScreenMove, smallScreenMove } from '#source/client/design-system/window-motion';
import '#source/client/design-system/window.css';

export enum WindowFocus {
  FREE = 'free',
  HELD = 'held',
}

export enum WindowLook {
  SEARCH = 'search',
  USUAL = 'usual',
}

const ESCAPE_REASON = 'escape-key';
const drop = {
  move: { duration: 0.26, ease: smoothEasing },
  rest: largeScreenMove.rest,
  start: { opacity: 0, transform: 'translateY(-1.5rem) scale(0.92)' },
} as const;
const fade = { duration: 0.24, ease: gentleEasing } as const;
const focusModes = {
  [WindowFocus.FREE]: false,
  [WindowFocus.HELD]: 'trap-focus',
} as const satisfies Record<WindowFocus, boolean | 'trap-focus'>;
const lookClasses = {
  [WindowLook.SEARCH]: 'list-window search-modal suggestion-modal',
  [WindowLook.USUAL]: 'family-window list-window suggestion-modal',
} satisfies Record<WindowLook, string>;
const rise = { duration: 0.32, ease: smoothEasing } as const;
const stillMove = { duration: 0 };

export function WindowShell(props: WindowShellProps): ReactNode {
  const { onClose } = useWindowFrame();
  return (
    <Dialog.Root
      disablePointerDismissal
      modal={focusModes[props.focus ?? WindowFocus.FREE]}
      onOpenChange={(_isOpen, change) => {
        const isAnswered = change.reason === ESCAPE_REASON && change.event.defaultPrevented;
        change.allowPropagation();
        change.cancel();
        if (!isAnswered) {
          onClose();
        }
      }}
      open={useIsPresent()}
    >
      <WindowPlace>
        <WindowPopup shell={props} />
      </WindowPlace>
    </Dialog.Root>
  );
}

function WindowPopup({ shell }: WindowPopupProps): ReactNode {
  const { popup } = shell;
  const { isInstant, name, onClose, order } = useWindowFrame();
  const opener = useRef(document.activeElement);
  const isStill = useMotionReduced() || isInstant;
  const look = shell.look ?? WindowLook.USUAL;
  useLayoutEffect(
    () => popup.current?.style.setProperty('--window-order', String(order)),
    [order, popup],
  );
  return (
    <Dialog.Popup
      aria-label={shell.label}
      aria-modal="true"
      className={lookClasses[look]}
      data-element={`${name}-modal`}
      data-height={shell.height}
      data-layer={shell.layer}
      data-screen
      data-width={shell.width}
      finalFocus={() => returnedFocus(popup.current, opener.current)}
      initialFocus={shell.initialFocus}
      onClick={(event: MouseEvent) => {
        if (event.target === event.currentTarget) {
          onClose();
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
      <WindowBox isStill={isStill} look={look}>
        {shell.children}
      </WindowBox>
    </Dialog.Popup>
  );
}

function WindowBox({ children, isStill, look }: WindowBoxProps): ReactNode {
  const { rest, start } = useSmallScreen() ? smallScreenMove : largeScreenMove;
  const below = { transform: start };
  const arrivals = {
    [WindowLook.SEARCH]: drop,
    [WindowLook.USUAL]: { move: rise, rest, start: below },
  } satisfies Record<WindowLook, object>;
  const arrival = arrivals[look];
  return (
    <Moving
      animate={{ opacity: 1, transform: arrival.rest }}
      className="list-box suggestion-box"
      exit={{ ...below, transition: isStill ? stillMove : rise }}
      initial={isStill ? false : arrival.start}
      transition={isStill ? stillMove : arrival.move}
    >
      {children}
    </Moving>
  );
}

function returnedFocus(popup: HTMLElement | null, opener: Element | null): HTMLElement | boolean {
  const { activeElement, body } = document;
  const isFocusFree =
    activeElement == null || activeElement === body || popup?.contains(activeElement) !== false;
  return isFocusFree && opener instanceof HTMLElement && opener.isConnected ? opener : isFocusFree;
}

type WindowBoxProps = { children: ReactNode; isStill: boolean; look: WindowLook };

type WindowPlaces = {
  initialFocus: RefObject<HTMLElement | null>;
  popup: RefObject<HTMLDivElement | null>;
};

type WindowPopupProps = { shell: WindowShellProps };

type WindowShellLook = {
  children: ReactNode;
  focus?: WindowFocus | undefined;
  height?: string | undefined;
  label?: string | undefined;
  layer?: string | undefined;
  look?: WindowLook | undefined;
  width?: string | undefined;
};

type WindowShellProps = WindowPlaces & WindowShellLook;
