import type { ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { closingEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import '#source/client/design-system/film.css';

const DIALOG_SELECTOR = '[role="dialog"]';
const appearing = { duration: 0.42, ease: 'easeInOut' } as const;
const gone = { opacity: 0, transition: { duration: 0 } } as const;
const seen = { opacity: 1 } as const;
const shrunk = {
  clipPath: ['circle(150% at 50% 70%)', 'circle(0% at 50% 70%)'],
  transition: { duration: 0.82, ease: closingEasing },
};
const transparent = { opacity: 0 } as const;

export function FilmWindow({ children, label, onEscape, reference }: FilmWindowProps): ReactNode {
  const isPresent = useIsPresent();
  const isStill = useMotionReduced();
  const { name } = useWindowFrame();
  return (
    <Dialog.Root
      disablePointerDismissal
      modal={isPresent ? 'trap-focus' : false}
      onOpenChange={(_isOpen, { event }) => {
        if (!isForWindowAbove(event, reference.current)) {
          onEscape();
        }
      }}
      open
    >
      <WindowPlace>
        <Dialog.Popup
          aria-label={label}
          aria-modal
          className="film"
          data-element={name}
          finalFocus={false}
          initialFocus={reference}
          ref={reference}
          render={
            <Moving
              animate={seen}
              exit={isStill ? gone : shrunk}
              initial={transparent}
              transition={appearing}
            />
          }
        >
          {children}
        </Dialog.Popup>
      </WindowPlace>
    </Dialog.Root>
  );
}

function isForWindowAbove({ target }: Event, film: HTMLElement | null): boolean {
  const pressed = target instanceof Element ? target.closest(DIALOG_SELECTOR) : null;
  return pressed != null && pressed !== film;
}

type FilmWindowProps = {
  children: ReactNode;
  label: string;
  onEscape: () => void;
  reference: RefObject<HTMLDivElement | null>;
};
