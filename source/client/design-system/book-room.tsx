import type { ReactNode } from 'react';
import { use, useLayoutEffect } from 'react';
import type { AreaMarker } from '#source/client/design-system/area-map';
import { BookStage } from '#source/client/design-system/book-stage';
import { Pressable } from '#source/client/design-system/button';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/book-room.css';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

const WHOLE_IN_PERCENT = 100;

function Choices(props: BookChoicesProps): ReactNode {
  return (
    <div className="book-choices">
      <div className="book-desk" ref={props.desk} />
      <div className="book-rows">{props.children}</div>
      {props.pages}
    </div>
  );
}

function FootLine(props: BookFootLineProps): ReactNode {
  const { action, note } = props;
  return (
    <div className="book-foot-line">
      <p aria-live="polite" className="book-note" data-error={note.isError} data-part="book-note">
        {note.text}
      </p>
      {action == null ? null : (
        <Pressable className="book-everything" onPress={() => action.onPress()}>
          {action.label}
        </Pressable>
      )}
    </div>
  );
}

function Progress(props: BookProgressProps): ReactNode {
  const bar = useStyleProperties<HTMLElement>({ transform: `scaleX(${String(props.share)})` });
  return (
    <div className="book-progress">
      <i className="book-progress-bar" ref={bar} />
      <progress
        aria-label={props.label}
        className="book-progress-value"
        max={WHOLE_IN_PERCENT}
        value={Math.round(props.share * WHOLE_IN_PERCENT)}
      />
    </div>
  );
}

function Root(props: BookRoomProps): ReactNode {
  const { stage } = props;
  const isGathering = stage === BookStage.GATHERING;
  const body = use(WindowBodyContext);
  const isStill = useMotionReduced();
  useLayoutEffect(() => {
    if (isGathering) {
      body.current?.scrollTo({ behavior: isStill ? 'auto' : 'smooth', top: 0 });
    }
  }, [body, isGathering, isStill]);
  return (
    <div className="book-room" data-part="book-room" data-stage={stage}>
      {props.children}
    </div>
  );
}

function Stage(props: BookStageProps): ReactNode {
  return (
    <div className="book-stage">
      <div className="book-tree">{props.children}</div>
      <div className="book-status">{props.status}</div>
    </div>
  );
}

function Status(props: BookStatusProps): ReactNode {
  return (
    <p aria-live="polite" className="book-status-line" data-part="book-status">
      {props.children}
    </p>
  );
}

function Phrase(props: BookPhraseProps): ReactNode {
  return (
    <p
      aria-hidden="true"
      className="book-phrase book-status-line"
      data-part="book-phrase"
      data-shown={props.isShown}
    >
      {props.children}
    </p>
  );
}

export const BookRoom = { Choices, FootLine, Phrase, Progress, Root, Stage, Status };

type BookAction = { label: string; onPress: () => void };

type BookChoicesProps = { children: ReactNode; desk: AreaMarker; pages: ReactNode };

type BookFootLineProps = { action: BookAction | null; note: BookNote };

type BookNote = { isError: boolean; text: string };

type BookPhraseProps = { children: string; isShown: boolean };

type BookProgressProps = { label: string; share: number };

type BookRoomProps = { children: ReactNode; stage: BookStage };

type BookStageProps = { children: ReactNode; status: ReactNode };

type BookStatusProps = { children: string };
