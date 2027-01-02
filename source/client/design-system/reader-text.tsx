import type { MouseEvent, ReactNode, Ref } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { memo } from 'react';

const NOTE_OPENER_SELECTOR = '.glossary-word';

function ReaderActions({ children }: ReaderPieceProps): ReactNode {
  return <div className="actions">{children}</div>;
}

function ReaderActionRow({ children }: ReaderPieceProps): ReactNode {
  return <div className="action-row">{children}</div>;
}

function ReaderCompare({ children }: ReaderPieceProps): ReactNode {
  return <div className="compare-opener">{children}</div>;
}

function ReaderClue({ children, label }: ReaderClueProps): ReactNode {
  return (
    <div className="clue-help" data-part="document-clue">
      <span className="badge warning">{label}</span>
      {children}
    </div>
  );
}

function ReaderEnd({ children }: ReaderPieceProps): ReactNode {
  return (
    <div className="document-end" data-part="document-end">
      {children}
    </div>
  );
}

function ReaderEndText({ children }: ReaderPieceProps): ReactNode {
  return (
    <p className="document-end-text" data-part="document-summary">
      {children}
    </p>
  );
}

function ReaderFoundWord({ children, isClosest }: FoundWordProps): ReactNode {
  return (
    <mark className="found-word" data-closest={isClosest ? '' : undefined}>
      {children}
    </mark>
  );
}

function ReaderHeading({ children }: ReaderPieceProps): ReactNode {
  return <h3 className="document-heading">{children}</h3>;
}

function ReaderHeadingRow({ children }: ReaderPieceProps): ReactNode {
  return <div className="text-heading">{children}</div>;
}

function ReaderHint({ children }: ReaderPieceProps): ReactNode {
  return (
    <p className="place-hint" data-part="place-hint">
      <svg aria-hidden="true" className="place-hint-icon" viewBox="0 0 24 24">
        <ellipse cx="12" cy="12" rx="9.500" ry="6" />
        <path d="M7.500 12h9" />
      </svg>
      {children}
    </p>
  );
}

function ReaderLevel({ children, legend, note }: ReaderLevelProps): ReactNode {
  return (
    <div className="document-level" data-part="document-level">
      <span className="level-legend">{legend}</span>
      {children}
      <p className="level-note">{note}</p>
    </div>
  );
}

function ReaderLineView({ children, hasBreak, id, marks }: ReaderLineProps): ReactNode {
  return (
    <>
      {hasBreak ? <br /> : null}
      <span
        className={classes('old-line', marks)}
        data-item={id}
        data-part="document-line"
        data-places=""
      >
        {children}
      </span>
    </>
  );
}

function ReaderLocation({ children }: ReaderPieceProps): ReactNode {
  return <p className="document-end-text document-location">{children}</p>;
}

function ReaderLockedNote({ children }: ReaderPieceProps): ReactNode {
  return (
    <p className="locked-note" data-part="locked-note">
      {children}
    </p>
  );
}

function ReaderNotice({ children }: ReaderPieceProps): ReactNode {
  return (
    <output className="voice-notice" data-part="voice-notice">
      {children}
    </output>
  );
}

function ReaderOldText({ children }: ReaderPieceProps): ReactNode {
  return (
    <p className="document-original" data-part="document-transcription" lang="pt">
      {children}
    </p>
  );
}

function ReaderOldWord({ meaning, term }: ReaderOldWordProps): ReactNode {
  return (
    <div>
      <dt className="old-word">{term}</dt>
      <dd className="old-word-meaning">{meaning}</dd>
    </div>
  );
}

function ReaderOldWords({ children, title }: ReaderOldWordsProps): ReactNode {
  return (
    <section className="old-words">
      <h4 className="old-words-title">{title}</h4>
      <dl className="old-words-list">{children}</dl>
    </section>
  );
}

function ReaderPartialNote({ children }: ReaderPieceProps): ReactNode {
  return <p className="partial-note">{children}</p>;
}

function ReaderPeople({ children }: ReaderPieceProps): ReactNode {
  return (
    <p className="document-people" data-part="document-people">
      {children}
    </p>
  );
}

function ReaderPerson({ address, children, id }: ReaderPersonProps): ReactNode {
  return (
    <a className="name-link" data-person={id} href={address}>
      {children}
    </a>
  );
}

function ReaderScroller(props: ReaderScrollerProps): ReactNode {
  return (
    <div
      className="document-text"
      data-element="document-text"
      data-part="document-text"
      onClick={(event) => pressText(event, props)}
      ref={props.scroller}
      role="presentation"
    >
      {props.children}
    </div>
  );
}

function ReaderSentenceView({ children, id, isPlaced, marks }: ReaderSentenceProps): ReactNode {
  return (
    <span
      className={classes('text-sentence', marks)}
      data-item={id}
      data-part="document-sentence"
      data-places={isPlaced ? '' : undefined}
    >
      {children}
    </span>
  );
}

function ReaderSheet({ children }: ReaderPieceProps): ReactNode {
  return <section className="text-sheet">{children}</section>;
}

function ReaderSpeedRow({ children }: ReaderPieceProps): ReactNode {
  return <div className="action-row reading-bar">{children}</div>;
}

function ReaderTextName({ children }: ReaderPieceProps): ReactNode {
  return <h3 className="document-heading text-name">{children}</h3>;
}

function ReaderTitle({ children }: ReaderPieceProps): ReactNode {
  return (
    <Dialog.Title className="document-title" data-part="document-title">
      {children}
    </Dialog.Title>
  );
}

function ReaderToday({ children }: ReaderPieceProps): ReactNode {
  return (
    <div className="document-today" data-part="document-today">
      {children}
    </div>
  );
}

function ReaderTodayText({ children }: ReaderPieceProps): ReactNode {
  return <p className="today-sentences">{children}</p>;
}

function ReaderTools({ children }: ReaderPieceProps): ReactNode {
  return <div className="text-tools">{children}</div>;
}

function ReaderVoiceHelp({ isOpen, onToggle, steps, title }: VoiceHelpProps): ReactNode {
  return (
    <details
      className="voice-help"
      data-part="voice-help"
      onToggle={({ currentTarget }) => onToggle(currentTarget.open)}
      open={isOpen}
    >
      <summary className="voice-help-title">{title}</summary>
      <ol className="voice-help-steps">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </details>
  );
}

function ReaderVoiceHint({ children }: ReaderPieceProps): ReactNode {
  return (
    <p className="voice-hint" data-part="voice-hint">
      {children}
    </p>
  );
}

function classes(...names: ReadonlyArray<string>): string {
  return names.join(' ');
}

function pressText(event: MouseEvent, { onItem, onPerson }: ReaderScrollerProps): void {
  const { currentTarget, target } = event;
  const isInside = target instanceof Element && currentTarget.contains(target);
  if (!isInside || target.closest(NOTE_OPENER_SELECTOR) != null) {
    return;
  }
  const personId = target.closest<HTMLElement>('[data-person]')?.dataset.person;
  const itemId = target.closest<HTMLElement>('[data-places]')?.dataset.item;
  if (personId != null) {
    event.preventDefault();
    onPerson(personId);
  } else if (itemId != null) {
    onItem(itemId);
  }
}

export const ReaderText = {
  ActionRow: ReaderActionRow,
  Actions: ReaderActions,
  Clue: ReaderClue,
  Compare: ReaderCompare,
  End: ReaderEnd,
  EndText: ReaderEndText,
  FoundWord: ReaderFoundWord,
  Heading: ReaderHeading,
  HeadingRow: ReaderHeadingRow,
  Hint: ReaderHint,
  Level: ReaderLevel,
  Line: memo(ReaderLineView),
  Location: ReaderLocation,
  LockedNote: ReaderLockedNote,
  Notice: ReaderNotice,
  OldText: ReaderOldText,
  OldWord: ReaderOldWord,
  OldWords: ReaderOldWords,
  PartialNote: ReaderPartialNote,
  People: ReaderPeople,
  Person: ReaderPerson,
  Scroller: ReaderScroller,
  Sentence: memo(ReaderSentenceView),
  Sheet: ReaderSheet,
  SpeedRow: ReaderSpeedRow,
  TextName: ReaderTextName,
  Title: ReaderTitle,
  Today: ReaderToday,
  TodayText: ReaderTodayText,
  Tools: ReaderTools,
  VoiceHelp: ReaderVoiceHelp,
  VoiceHint: ReaderVoiceHint,
} as const;

type FoundWordProps = { children: string; isClosest: boolean };

type ReaderClueProps = { children: ReactNode; label: string };

type ReaderLevelProps = { children: ReactNode; legend: string; note: string };

type ReaderLineProps = { children: ReactNode; hasBreak: boolean; id: string; marks: string };

type ReaderOldWordProps = { meaning: ReactNode; term: ReactNode };

type ReaderOldWordsProps = { children: ReactNode; title: ReactNode };

type ReaderPersonProps = { address: string; children: ReactNode; id: string };

type ReaderPieceProps = { children: ReactNode };

type ReaderScrollerProps = {
  children: ReactNode;
  onItem: (id: string) => void;
  onPerson: (id: string) => void;
  scroller: Ref<HTMLDivElement>;
};

type ReaderSentenceProps = { children: ReactNode; id: string; isPlaced: boolean; marks: string };

type VoiceHelpProps = {
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
  steps: ReadonlyArray<string>;
  title: string;
};
