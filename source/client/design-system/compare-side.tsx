import type { ReactNode, Ref } from 'react';
import {
  CompareButton,
  CompareIcon,
  CompareShape,
} from '#source/client/design-system/compare-button';

function ChoiceButton({ button, label, note, onPress, title }: ChoiceProps): ReactNode {
  return (
    <button
      aria-label={label}
      className="compare-choice"
      data-part="compare-choice"
      onClick={onPress}
      ref={button}
      type="button"
    >
      <span className="compare-choice-text">
        <b className="compare-choice-title">{title}</b>
        {note == null ? null : <small className="compare-choice-detail">{note}</small>}
      </span>
      <CompareIcon shape={CompareShape.CHANGE} />
    </button>
  );
}

function CompareLine({ children, isMarked, onPress }: LineProps): ReactNode {
  return (
    <span
      className={isMarked ? 'compare-line marked' : 'compare-line'}
      data-marked={isMarked}
      data-part="compare-line"
      onClick={onPress}
      role="presentation"
    >
      {children}
    </span>
  );
}

function CompareText({ children, hasMark, text }: TextProps): ReactNode {
  return (
    <div
      className="compare-text"
      data-marked={hasMark}
      data-part="compare-text"
      data-scroll-area=""
      lang="pt"
      ref={text}
    >
      {children}
    </div>
  );
}

function PicturePage({ label, onReady }: PictureProps): ReactNode {
  return (
    <canvas
      aria-label={label}
      className="compare-canvas"
      data-part="compare-canvas"
      ref={onReady}
      role="img"
    />
  );
}

function PictureTable({ children }: PieceProps): ReactNode {
  return <div className="compare-table">{children}</div>;
}

function SaidReading({ children, label }: SaidProps): ReactNode {
  return (
    <p className="compare-says" data-part="compare-says">
      <span>{label}</span> <b className="compare-reading">{children}</b>
    </p>
  );
}

function SheetTurns({ next, place, previous }: TurnsProps): ReactNode {
  const { onPress: onNext } = next;
  const { onPress: onPrevious } = previous;
  return (
    <div className="compare-sheets">
      <CompareButton
        isDisabled={previous.isDisabled}
        label={previous.label}
        onPress={onPrevious}
        part="previous-sheet"
        shape={CompareShape.BACK}
      />
      <span aria-live="polite" data-part="compare-place">
        {place}
      </span>
      <CompareButton
        isDisabled={next.isDisabled}
        label={next.label}
        onPress={onNext}
        part="next-sheet"
        shape={CompareShape.FORWARD}
      />
    </div>
  );
}

function SideFrame({ children }: PieceProps): ReactNode {
  return <div className="compare-sides">{children}</div>;
}

function SidePart({ children, picture }: SideProps): ReactNode {
  return (
    <section className="compare-side" data-part="compare-side" data-picture={picture}>
      {children}
    </section>
  );
}

function TextHint({ children }: PieceProps): ReactNode {
  return <p className="compare-hint">{children}</p>;
}

function WaitButton({ children, onPress }: WaitProps): ReactNode {
  return (
    <button className="compare-wait" data-part="compare-wait" onClick={onPress} type="button">
      <svg aria-hidden="true" className="thumbnail-leaf" viewBox="0 -6 16 12">
        <use href="#leaf-shape" />
      </svg>
      <output data-part="compare-status">{children}</output>
    </button>
  );
}

function ZoomButtons({ closer, farther }: ZoomProps): ReactNode {
  const { onPress: onCloser } = closer;
  const { onPress: onFarther } = farther;
  return (
    <div className="compare-zoom">
      <CompareButton
        label={closer.label}
        onPress={onCloser}
        part="closer"
        shape={CompareShape.CLOSER}
      />
      <CompareButton
        label={farther.label}
        onPress={onFarther}
        part="farther"
        shape={CompareShape.FARTHER}
      />
    </div>
  );
}

export const CompareSide = {
  Choice: ChoiceButton,
  Frame: SideFrame,
  Hint: TextHint,
  Line: CompareLine,
  Picture: PicturePage,
  Root: SidePart,
  Says: SaidReading,
  Table: PictureTable,
  Text: CompareText,
  Turns: SheetTurns,
  Wait: WaitButton,
  Zoom: ZoomButtons,
} as const;

type ChoiceProps = {
  button: Ref<HTMLButtonElement>;
  label: string;
  note: string | null;
  onPress: () => void;
  title: string;
};

type LineProps = { children: string; isMarked: boolean; onPress: () => void };

type NamedPress = { label: string; onPress: () => void };

type PictureProps = { label: string; onReady: (canvas: HTMLCanvasElement) => () => void };

type PieceProps = { children: ReactNode };

type SaidProps = { children: string; label: string };

type SheetTurn = { isDisabled: boolean; label: string; onPress: () => void };

type SideProps = { children: ReactNode; picture: string };

type TextProps = {
  children?: ReactNode;
  hasMark?: boolean | undefined;
  text?: Ref<HTMLDivElement> | undefined;
};

type TurnsProps = { next: SheetTurn; place: string; previous: SheetTurn };

type WaitProps = { children: string | null; onPress: () => void };

type ZoomProps = { closer: NamedPress; farther: NamedPress };
