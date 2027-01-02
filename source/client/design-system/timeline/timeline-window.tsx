import type { ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving, span as MovingText } from 'motion/react-m';
import { useRef } from 'react';
import { IconButton } from '#source/client/design-system/button';
import { smoothEasing } from '#source/client/design-system/easing';
import { CloseIcon } from '#source/client/design-system/icon';
import { useEscape } from '#source/client/design-system/use-escape';
import { useLightExit } from '#source/client/design-system/use-light-exit';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame, WindowBodyContext } from '#source/client/design-system/window-frame';
import '#source/client/design-system/timeline/timeline.css';

export enum TimelineFocus {
  FREE = 'free',
  HELD = 'held',
}

const fadeIn = { duration: 0.36, ease: 'easeOut' } as const;
const fadeOut = { duration: 0.24, ease: 'easeIn' } as const;
const still = { duration: 0 };
const hidden = { opacity: 0 };
const shown = { opacity: 1 };
const yearMove = { duration: 0.22, ease: smoothEasing } as const;
const yearRest = { opacity: 1, transform: 'translateY(0px)' };
const yearStart = { opacity: 0.2, transform: 'translateY(5px)' };

export function TimelineWindow(props: TimelineWindowProps): ReactNode {
  const { name, onClose } = useWindowFrame();
  const isPresent = useIsPresent();
  const isHeld = isPresent && props.focus === TimelineFocus.HELD;
  const isStill = useMotionReduced();
  const opener = useRef(document.activeElement);
  const popup = useRef<HTMLDivElement>(null);
  useEscape(isHeld ? onClose : null);
  useLightExit(popup);
  return (
    <Dialog.Root disablePointerDismissal modal={isHeld ? 'trap-focus' : false} open={isPresent}>
      <WindowPlace>
        <Dialog.Popup
          aria-modal="true"
          className="timeline"
          data-element={name}
          finalFocus={() => openerToFocus(opener.current)}
          initialFocus={popup}
          ref={popup}
          render={
            <Moving
              animate={shown}
              exit={{ ...hidden, transition: isStill ? still : fadeOut }}
              initial={isStill ? false : hidden}
              transition={isStill ? still : fadeIn}
            />
          }
        >
          {props.children}
        </Dialog.Popup>
      </WindowPlace>
    </Dialog.Root>
  );
}

export function TimelineScroll({
  children,
  onScroll,
  page,
  scroll,
}: TimelineScrollProps): ReactNode {
  return (
    <WindowBodyContext value={scroll}>
      <div
        className="timeline-scroll"
        data-element="timeline-scroll"
        onScroll={onScroll}
        ref={scroll}
      >
        <div className="timeline-page" data-part="timeline-page" ref={page}>
          {children}
        </div>
      </div>
    </WindowBodyContext>
  );
}

export function TimelineTop({ closeLabel, title, year }: TimelineTopProps): ReactNode {
  const { onClose } = useWindowFrame();
  const isStill = useMotionReduced();
  return (
    <div className="timeline-top">
      <Dialog.Title className="timeline-heading">{title}</Dialog.Title>
      <MovingText
        animate={yearRest}
        aria-hidden="true"
        className="timeline-current-year"
        data-part="current-year"
        initial={isStill ? false : yearStart}
        key={year}
        transition={yearMove}
      >
        {year}
      </MovingText>
      <IconButton icon={CloseIcon} label={closeLabel} onPress={onClose} part="close" />
    </div>
  );
}

function openerToFocus(opener: Element | null): HTMLElement | false {
  const isReachable = opener instanceof HTMLElement && opener.isConnected;
  return isReachable && opener !== document.body ? opener : false;
}

type TimelineScrollProps = {
  children: ReactNode;
  onScroll: () => void;
  page: RefObject<HTMLDivElement | null>;
  scroll: RefObject<HTMLDivElement | null>;
};

type TimelineTopProps = { closeLabel: string; title: string; year: string };

type TimelineWindowProps = { children: ReactNode; focus: TimelineFocus };
