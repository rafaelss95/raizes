import type { MouseEvent, ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced, useSmallScreen } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import '#source/client/design-system/window.css';

export enum WindowLook {
  SEARCH = 'search',
  USUAL = 'usual',
}

const ESCAPE_REASON = 'escape-key';
const drop = {
  end: { transform: 'translateY(0rem) scale(1)' },
  move: { duration: 0.26, ease: smoothEasing },
  start: { opacity: 0, transform: 'translateY(-1.5rem) scale(0.92)' },
} as const;
const fade = { duration: 0.24, ease: gentleEasing } as const;
const largeScreenPlace = {
  end: { transform: 'translateY(0rem) scale(1)' },
  start: { transform: 'translateY(1.125rem) scale(0.96)' },
} as const;
const lookClasses = {
  [WindowLook.SEARCH]: 'list-window search-modal suggestion-modal',
  [WindowLook.USUAL]: 'family-window list-window suggestion-modal',
} satisfies Record<WindowLook, string>;
const rise = { duration: 0.32, ease: smoothEasing } as const;
const smallScreenPlace = {
  end: { transform: 'translateY(0%)' },
  start: { transform: 'translateY(100%)' },
} as const;
const stillMove = { duration: 0 };

export function WindowShell(props: WindowShellProps): ReactNode {
  const { onClose } = useWindowFrame();
  return (
    <Dialog.Root
      disablePointerDismissal
      modal={false}
      onOpenChange={(_isOpen, { event, reason }) => {
        if (reason !== ESCAPE_REASON || !event.defaultPrevented) {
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
  const { isInstant, name, onClose } = useWindowFrame();
  const isStill = useMotionReduced() || isInstant;
  const look = shell.look ?? WindowLook.USUAL;
  return (
    <Dialog.Popup
      aria-label={shell.label}
      aria-modal="true"
      className={lookClasses[look]}
      data-element={`${name}-modal`}
      data-height={shell.height}
      data-layer={shell.layer}
      data-screen
      initialFocus={shell.initialFocus}
      onClick={(event: MouseEvent) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      ref={shell.popup}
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
  const below = useSmallScreen() ? smallScreenPlace : largeScreenPlace;
  const arrivals = {
    [WindowLook.SEARCH]: drop,
    [WindowLook.USUAL]: { ...below, move: rise },
  } satisfies Record<WindowLook, object>;
  const arrival = arrivals[look];
  return (
    <Moving
      animate={{ ...arrival.end, opacity: 1, transitionEnd: { transform: 'none' } }}
      className="list-box suggestion-box"
      exit={{ ...below.start, transition: isStill ? stillMove : rise }}
      initial={isStill ? false : arrival.start}
      transition={isStill ? stillMove : arrival.move}
    >
      {children}
    </Moving>
  );
}

type WindowBoxProps = { children: ReactNode; isStill: boolean; look: WindowLook };

type WindowFocus = {
  initialFocus: RefObject<HTMLElement | null>;
  popup: RefObject<HTMLDivElement | null>;
};

type WindowPopupProps = { shell: WindowShellProps };

type WindowShellLook = {
  children: ReactNode;
  height?: string | undefined;
  label?: string | undefined;
  layer?: string | undefined;
  look?: WindowLook | undefined;
};

type WindowShellProps = WindowFocus & WindowShellLook;
