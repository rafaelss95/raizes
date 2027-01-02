import type { ReactNode } from 'react';
import { classNames } from '#source/client/design-system/class-names';
import '#source/client/design-system/spoken-text.css';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum FigurePlace {
  CHILD = 'child',
  FARTHEST = 'farthest',
  FATHER = 'father',
  MOTHER = 'mother',
  NEAREST = 'nearest',
  NEXT = 'next',
}

export enum FigureLink {
  PROVEN = 'proven',
  WEAK = 'weak',
}

export enum FigureRow {
  GRID = 'grid',
  ROW = 'row',
}

export enum SiblingRoom {
  MANY_AFTER = 'many-after',
  MANY_BEFORE = 'many-before',
  MORE_AFTER = 'more-after',
  MORE_BEFORE = 'more-before',
  SOME_AFTER = 'some-after',
  SOME_BEFORE = 'some-before',
}

const TRAIL_MARK = '\u203A';
const figureClasses = {
  [FigurePlace.CHILD]: 'child figure reading-button',
  [FigurePlace.FARTHEST]: 'distance-3 figure neighbor reading-button',
  [FigurePlace.FATHER]: 'father figure reading-button',
  [FigurePlace.MOTHER]: 'figure mother reading-button',
  [FigurePlace.NEAREST]: 'distance-1 figure neighbor reading-button',
  [FigurePlace.NEXT]: 'distance-2 figure neighbor reading-button',
} satisfies Record<FigurePlace, string>;
const linkClasses = {
  [FigureLink.PROVEN]: false,
  [FigureLink.WEAK]: 'weak-parentage',
} satisfies Record<FigureLink, string | false>;
const rowClasses = {
  [FigureRow.GRID]: 'children in-grid',
  [FigureRow.ROW]: 'children in-row',
} satisfies Record<FigureRow, string>;

export function Figure(props: FigureProps): ReactNode {
  return (
    <button
      className={classNames(
        figureClasses[props.place],
        linkClasses[props.link ?? FigureLink.PROVEN],
      )}
      data-focus={props.personId}
      title={props.title}
      type="button"
    >
      {props.picture}
      <Words className="figure-name" tag={WordsTag.NAME}>
        {props.name}
      </Words>
      {props.note.length === 0 ? null : <em className="figure-note">{props.note}</em>}
      <Words className="figure-years" tag={WordsTag.NOTE}>
        {props.years}
      </Words>
      {props.spoken == null ? null : <span className="spoken-text">{props.spoken}</span>}
    </button>
  );
}

export function FigureChildren({ children, heading, row }: FigureChildrenProps): ReactNode {
  return (
    <div className={rowClasses[row]} data-part="children">
      {heading == null ? null : (
        <Words className="children-count" tag={WordsTag.HEADING_3}>
          {heading}
        </Words>
      )}
      <div className="children-figures">{children}</div>
    </div>
  );
}

export function FigureParents({ children, link }: FigureParentsProps): ReactNode {
  return <div className={classNames('parents', linkClasses[link])}>{children}</div>;
}

export function FigureSiblings(props: FigureSiblingsProps): ReactNode {
  const row = useStyleProperties<HTMLDivElement>({
    '--after-count': String(props.after.length),
    '--before-count': String(props.before.length),
  });
  return (
    <div className={['siblings', ...props.rooms].join(' ')} ref={row}>
      <div className="before side">{props.before}</div>
      <div className="middle">{props.children}</div>
      <div className="after side">{props.after}</div>
    </div>
  );
}

export function FigureTrail({ children, current, label }: FigureTrailProps): ReactNode {
  return (
    <nav aria-label={label} className="trail">
      {children}
      <b aria-current="true" className="trail-here">
        {current}
      </b>
    </nav>
  );
}

export function MiddleFigure(props: MiddleFigureProps): ReactNode {
  return (
    <article className="center">
      <em className="center-kinship">{props.kinship}</em>
      <h2 className="center-name">{props.name}</h2>
      <span className="when">{props.facts}</span>
      {props.note == null ? null : <span className="link-note">{props.note}</span>}
      {props.children}
      <button className="reading-button see-person" data-person-row={props.personId} type="button">
        {props.action}
      </button>
    </article>
  );
}

export function PartnerLine(props: PartnerLineProps): ReactNode {
  return (
    <Words className="partner-line" tag={WordsTag.PARAGRAPH}>
      {props.children}
      <button
        className="partner-link reading-button"
        data-focus={props.personId}
        title={props.title}
        type="button"
      >
        {props.name}
      </button>
    </Words>
  );
}

export function PortraitFrame({ children, isEntering }: PortraitFrameProps): ReactNode {
  return (
    <div className={classNames('portrait', isEntering && 'entering')} data-part="portrait">
      {children}
    </div>
  );
}

export function SiblingDots({ count, label, place }: SiblingDotsProps): ReactNode {
  return (
    <div aria-label={label} className="points">
      {[...Array.from({ length: count }).keys()].map((position) => (
        <i className={classNames('sibling-dot', position === place && 'here')} key={position} />
      ))}
    </div>
  );
}

export function TrailStep({ children, personId }: TrailStepProps): ReactNode {
  return (
    <>
      <button className="reading-button trail-step" data-focus={personId} type="button">
        {children}
      </button>
      <span aria-hidden="true">{TRAIL_MARK}</span>
    </>
  );
}

export function UnknownFigure({ action, name, personId }: UnknownFigureProps): ReactNode {
  return (
    <button className="empty figure reading-button" data-suggest={personId} type="button">
      <span aria-hidden="true" className="monogram">
        ?
      </span>
      <Words className="figure-name" tag={WordsTag.NAME}>
        {name}
      </Words>
      <em className="figure-note">{action}</em>
    </button>
  );
}

type FigureChildrenProps = { children: ReactNode; heading: string | null; row: FigureRow };

type FigureDetails = {
  link?: FigureLink;
  note: string;
  picture: ReactNode;
  place: FigurePlace;
  spoken: string | null;
  title: string;
  years: ReactNode;
};

type FigureParentsProps = { children: ReactNode; link: FigureLink };

type FigureProps = FigureDetails & NamedPerson;

type FigureSiblingsProps = {
  after: ReadonlyArray<ReactNode>;
  before: ReadonlyArray<ReactNode>;
  children: ReactNode;
  rooms: ReadonlyArray<SiblingRoom>;
};

type FigureTrailProps = { children: ReactNode; current: string; label: string };

type MiddleFigureDetails = {
  action: string;
  children: ReactNode;
  facts: ReactNode;
  kinship: string;
  note: string | null;
};

type MiddleFigureProps = MiddleFigureDetails & NamedPerson;

type NamedPerson = { name: string; personId: string };

type PartnerLineDetails = { children: ReactNode; title: string };

type PartnerLineProps = NamedPerson & PartnerLineDetails;

type PortraitFrameProps = { children: ReactNode; isEntering: boolean };

type SiblingDotsProps = { count: number; label: string; place: number };

type TrailStepProps = { children: string; personId: string };

type UnknownFigureDetails = { action: string };

type UnknownFigureProps = NamedPerson & UnknownFigureDetails;
