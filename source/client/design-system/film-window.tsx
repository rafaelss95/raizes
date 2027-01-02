import type { TargetAndTransition, Transition } from 'motion/react';
import type { ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { closingEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import '#source/client/design-system/film.css';
import '#source/client/design-system/journey.css';
import '#source/client/design-system/story-film.css';

export enum FilmLook {
  JOURNEY = 'journey',
  OPENING = 'opening',
  STORY = 'story',
}

const DIALOG_SELECTOR = '[role="dialog"]';
const gone = { opacity: 0, transition: { duration: 0 } } as const;
const seen = { opacity: 1 } as const;
const shrunk = {
  clipPath: ['circle(150% at 50% 70%)', 'circle(0% at 50% 70%)'],
  transition: { duration: 0.82, ease: closingEasing },
};
const transparent = { opacity: 0 } as const;
const faded = { opacity: 0, transition: { duration: 0.26, ease: 'easeIn' } } as const;
const looks = {
  [FilmLook.JOURNEY]: {
    appearing: { duration: 0.42, ease: 'easeOut' },
    className: 'journey',
    leaving: faded,
  },
  [FilmLook.OPENING]: {
    appearing: { duration: 0.42, ease: 'linear' },
    className: 'film',
    leaving: shrunk,
  },
  [FilmLook.STORY]: {
    appearing: { duration: 0.42, ease: 'easeOut' },
    className: 'story-film',
    leaving: faded,
  },
} as const satisfies Record<FilmLook, FilmMotion>;

export function FilmWindow(props: FilmWindowProps): ReactNode {
  const { children, label, look, onEscape, reference } = props;
  const { appearing, className, leaving } = looks[look];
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
          className={className}
          data-element={name}
          finalFocus={false}
          initialFocus={reference}
          ref={reference}
          render={
            <Moving
              animate={seen}
              exit={isStill ? gone : leaving}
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

type FilmMotion = { appearing: Transition; className: string; leaving: TargetAndTransition };

type FilmWindowProps = {
  children: ReactNode;
  label: string;
  look: FilmLook;
  onEscape: () => void;
  reference: RefObject<HTMLDivElement | null>;
};
