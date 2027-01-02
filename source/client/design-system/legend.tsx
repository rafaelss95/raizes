import type { ReactNode } from 'react';
import { fieldset as MovingGroup } from 'motion/react-m';
import { smoothEasing } from '#source/client/design-system/easing';
import { LegendGlyph, LegendGlyphName } from '#source/client/design-system/legend-glyph';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/legend.css';
import '#source/client/design-system/spoken-text.css';

const away = { opacity: 0, transform: 'translateY(0.375rem) scale(0.98)' } as const;
const here = { opacity: 1, transform: 'translateY(0rem) scale(1)' } as const;
const shift = { duration: 0.18, ease: smoothEasing } as const;
const still = { duration: 0 } as const;
export const Legend = { Example, Explanation, Group, Popup, Row, Side, Sides } as const;

export enum LegendCorner {
  BRANCH = 'branch',
  DATES = 'dates',
  FLAG = 'flag',
  SOURCE = 'source',
}

export enum LegendColumn {
  SAMPLES = 'samples',
  SYMBOLS = 'symbols',
}

function Example({ card, notes }: ExampleProps): ReactNode {
  return (
    <div className="legend-example">
      {notes.map(({ corner, text, title }) => (
        <span className="legend-note" data-corner={corner} key={corner}>
          <b className="legend-note-title">{title}</b> {text}
        </span>
      ))}
      <div aria-hidden="true" className="legend-card">
        <span className="card-flag legend-card-flag">
          <img
            alt=""
            className="legend-card-flag-picture"
            data-part="legend-flag"
            src={card.flag}
          />
          {card.state}
        </span>
        <span className="legend-card-initials">{card.initials}</span>
        <i>{card.kinship}</i>
        <b className="legend-card-name">{card.name}</b>
        <span>{card.surname}</span>
        <span className="legend-card-years">
          <LegendGlyph name={LegendGlyphName.MIXED} />
          <span>{card.years}</span>
        </span>
      </div>
    </div>
  );
}

function Explanation({ children }: ExplanationProps): ReactNode {
  return <span className="legend-explanation">{children}</span>;
}

function Group({ children, column, title }: GroupProps): ReactNode {
  return (
    <div className="legend-group" data-column={column}>
      <b className="legend-heading">{title}</b>
      {children}
    </div>
  );
}

function Popup({ children, id, isOpen, label }: PopupProps): ReactNode {
  const isStill = useMotionReduced();
  return isOpen ? (
    <MotionScope>
      <MovingGroup
        animate={here}
        aria-label={label}
        className="legend-popup"
        data-part="legend-popup"
        id={id}
        initial={away}
        transition={isStill ? still : shift}
      >
        {children}
      </MovingGroup>
    </MotionScope>
  ) : null;
}

function Row({ children, sign, spokenSign }: RowProps): ReactNode {
  return (
    <span className="legend-row">
      <span className="legend-sign">{sign}</span>
      <span>
        {spokenSign == null ? null : <span className="spoken-text">{spokenSign} </span>}
        {children}
      </span>
    </span>
  );
}

function Side({ children, sign }: SideProps): ReactNode {
  return (
    <span className="legend-side">
      {sign}
      {children}
    </span>
  );
}

function Sides({ children }: SidesProps): ReactNode {
  return <span className="legend-sides">{children}</span>;
}

type ExampleCard = {
  flag: string;
  initials: string;
  kinship: string;
  name: string;
  state: string;
  surname: string;
  years: ReactNode;
};

type ExampleNote = { corner: LegendCorner; text: string; title: string };

type ExampleProps = { card: ExampleCard; notes: ReadonlyArray<ExampleNote> };

type ExplanationProps = { children: string };

type GroupProps = { children: ReactNode; column: LegendColumn; title: string };

type PopupProps = { children: ReactNode; id: string; isOpen: boolean; label: string };

type RowProps = SideProps & SpokenSign;

type SideProps = { children: string; sign: ReactNode };

type SidesProps = { children: ReactNode };

type SpokenSign = { spokenSign?: string };
