import type { MouseEvent, ReactNode, RefObject } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { useIsPresent } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { useLayoutEffect, useRef } from 'react';
import { lookClasses, ButtonLook } from '#source/client/design-system/button';
import { gentleEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { WindowPlace } from '#source/client/design-system/window-body';

const OPENING_EVENT = 'opening';
const fade = { duration: 0.24, ease: gentleEasing } as const;
const still = { duration: 0 } as const;

export function QuestionWindow(props: QuestionWindowProps): ReactNode {
  const { onRefuse } = props;
  const isStill = useMotionReduced();
  const openedAt = useOpeningTime();
  const refusal = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root
      onOpenChange={(_isOpen, change) => {
        change.cancel();
        if (change.event.timeStamp > openedAt.current) {
          change.event.preventDefault();
          onRefuse();
        }
      }}
      open={useIsPresent()}
    >
      <WindowPlace>
        <AlertDialog.Popup
          aria-modal="true"
          className="confirm-window suggestion-modal"
          data-screen
          initialFocus={refusal}
          onClick={(event: MouseEvent) => {
            if (event.target === event.currentTarget) {
              onRefuse();
            }
          }}
          render={
            <Moving
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              initial={isStill ? false : { opacity: 0 }}
              transition={isStill ? still : fade}
            />
          }
        >
          <QuestionBox question={props} refusal={refusal} />
        </AlertDialog.Popup>
      </WindowPlace>
    </AlertDialog.Root>
  );
}

function QuestionBox({ question, refusal }: QuestionBoxProps): ReactNode {
  return (
    <div className="confirm-box">
      <AlertDialog.Title className="confirm-title">{question.title}</AlertDialog.Title>
      <AlertDialog.Description className="confirm-text">{question.text}</AlertDialog.Description>
      <div className="button-row">
        <button
          className={lookClasses[ButtonLook.DANGER]}
          onClick={() => question.onAccept()}
          type="button"
        >
          {question.acceptText}
        </button>
        <button
          className={lookClasses[ButtonLook.PLAIN]}
          onClick={() => question.onRefuse()}
          ref={refusal}
          type="button"
        >
          {question.refuseText}
        </button>
      </div>
    </div>
  );
}

function useOpeningTime(): RefObject<number> {
  const openedAt = useRef(0);
  useLayoutEffect(() => {
    openedAt.current = new Event(OPENING_EVENT).timeStamp;
  }, []);
  return openedAt;
}

type QuestionAnswers = { onAccept: () => void; onRefuse: () => void };

type QuestionBoxProps = {
  question: QuestionWindowProps;
  refusal: RefObject<HTMLButtonElement | null>;
};

type QuestionTexts = { acceptText: string; refuseText: string; text: string; title: string };

type QuestionWindowProps = QuestionAnswers & QuestionTexts;
