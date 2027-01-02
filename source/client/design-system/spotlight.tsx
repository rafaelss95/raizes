import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MotionConfig, useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useRef } from 'react';
import type { SpotlightContent } from '#source/client/design-system/spotlight-note';
import { gentleEasing } from '#source/client/design-system/easing';
import { SpotlightLight } from '#source/client/design-system/spotlight-light';
import { SpotlightNote } from '#source/client/design-system/spotlight-note';
import { useFrames } from '#source/client/design-system/use-frames';
import { useNoteFocus } from '#source/client/design-system/use-note-focus';
import { useSpotlightKeys } from '#source/client/design-system/use-spotlight-keys';
import { useSpotlightPlacement } from '#source/client/design-system/use-spotlight-placement';
import '#source/client/design-system/spotlight.css';

const appearing = { duration: 0.3, ease: gentleEasing } as const;

export function Spotlight(props: SpotlightProps): ReactNode {
  const { content, isPaused, onLightPress, onMissing, step, target } = props;
  const area = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const isPresent = useIsPresent();
  const placement = useSpotlightPlacement({ area, index: step, note });
  useSpotlightKeys({ note, onLeave: content.onSkip, onNext: content.onNext });
  useNoteFocus(note);
  useFrames((_now, elapsed) => {
    if (!isPresent || isPaused()) {
      return;
    }
    const element = target();
    if (element == null) {
      onMissing();
    } else {
      placement.follow(element.getBoundingClientRect(), elapsed);
    }
  });
  return (
    <MotionConfig reducedMotion="user">
      <Dialog.Root disablePointerDismissal modal={isPresent ? 'trap-focus' : false} open>
        <Dialog.Portal>
          <Moving
            animate={{ opacity: Number(placement.note != null) }}
            className="spotlight"
            data-part="spotlight"
            initial={{ opacity: 0 }}
            transition={appearing}
          >
            <div className="spotlight-area" ref={area} />
            <SpotlightLight box={placement.light} onPress={onLightPress} />
            <SpotlightNote
              content={content}
              isReady={placement.isReady}
              note={note}
              place={placement.note}
            />
          </Moving>
        </Dialog.Portal>
      </Dialog.Root>
    </MotionConfig>
  );
}

type SpotlightProps = {
  content: SpotlightContent;
  isPaused: () => boolean;
  onLightPress: () => void;
  onMissing: () => void;
  step: number;
  target: () => Element | null;
};
