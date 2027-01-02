import type { ReactNode } from 'react';
import '#source/client/design-system/report.css';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum FactsLook {
  PERSON = 'person',
  UNION = 'union',
}

export enum NoteTone {
  PLAIN = 'plain',
  WARNING = 'warning',
}

export enum PeopleOrder {
  LISTED = 'listed',
  NUMBERED = 'numbered',
}

export enum ReportLook {
  EVEN = 'even',
  SPACED = 'spaced',
}

const factsClasses = {
  [FactsLook.PERSON]: 'sheet-facts',
  [FactsLook.UNION]: 'sheet-facts sheet-union',
} satisfies Record<FactsLook, string>;
const listTags = {
  [PeopleOrder.LISTED]: 'ul',
  [PeopleOrder.NUMBERED]: 'ol',
} as const satisfies Record<PeopleOrder, string>;
const noteClasses = {
  [NoteTone.PLAIN]: 'report-note',
  [NoteTone.WARNING]: 'report-note report-warning',
} satisfies Record<NoteTone, string>;

function Entry({ children, name, number, onOpen, state, years, ...line }: EntryProps): ReactNode {
  return (
    <li
      className="report-person"
      data-direct-line={line.isDirectLine === true ? '' : undefined}
      data-state={state ?? undefined}
    >
      <Pressable className="report-open" onPress={onOpen}>
        {number != null && <span className="report-number">{number}</span>}
        <span className="report-name">{name}</span>
        {years != null && <span className="report-years">{years}</span>}
      </Pressable>
      {children}
    </li>
  );
}

function Facts({ facts, look }: FactsProps): ReactNode {
  return (
    <dl className={factsClasses[look]}>
      {facts.map(({ label, text }) => (
        <div className="sheet-fact" key={label}>
          <dt className="sheet-label">{label}</dt>
          <dd className="sheet-value">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Family({ children, link, title }: FamilyProps): ReactNode {
  return (
    <div className="report-family">
      <div className="report-parents">
        <span>{title}</span>
        {link}
      </div>
      {children}
    </div>
  );
}

function Couple({ children }: PartProps): ReactNode {
  return <div className="sheet-couple">{children}</div>;
}

function Link({ onOpen, text }: LinkProps): ReactNode {
  return (
    <Pressable className="report-link" onPress={onOpen}>
      {text}
    </Pressable>
  );
}

function LockedEntry({ text }: TextProps): ReactNode {
  return (
    <li className="report-person sheet-locked">
      <svg aria-hidden="true" className="sheet-lock" viewBox="0 0 24 24">
        <path d="M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3" />
        <rect height="9.500" rx="2.200" width="13" x="5.500" y="10.500" />
        <path d="M12 14.300v2" />
      </svg>
      <span className="report-name">{text}</span>
    </li>
  );
}

function Note({ text, tone = NoteTone.PLAIN }: NoteProps): ReactNode {
  return <span className={noteClasses[tone]}>{text}</span>;
}

function Notice({ text }: TextProps): ReactNode {
  return (
    <Words className="report-legend" tag={WordsTag.PARAGRAPH}>
      {text}
    </Words>
  );
}

function People({ children, order = PeopleOrder.NUMBERED }: PeopleProps): ReactNode {
  const List = listTags[order];
  return <List className="report-people">{children}</List>;
}

function Root({ children, look }: RootProps): ReactNode {
  return (
    <div className="report-body" data-look={look}>
      {children}
    </div>
  );
}

function Section({ children, title }: SectionProps): ReactNode {
  return (
    <section className="report-section">
      <Words className="report-heading" tag={WordsTag.HEADING_3}>
        {title}
      </Words>
      {children}
    </section>
  );
}

function Person({ children, name, onOpen }: PersonProps): ReactNode {
  return (
    <section className="sheet-person">
      <Pressable className="report-open" onPress={onOpen}>
        <span className="sheet-name">{name}</span>
      </Pressable>
      {children}
    </section>
  );
}

function Pill({ text }: TextProps): ReactNode {
  return <span className="report-pill">{text}</span>;
}

function Summary({ text }: TextProps): ReactNode {
  return (
    <Words className="report-summary" part="summary" tag={WordsTag.PARAGRAPH}>
      {text}
    </Words>
  );
}

export const Report = {
  Couple,
  Entry,
  Facts,
  Family,
  Link,
  LockedEntry,
  Note,
  Notice,
  People,
  Person,
  Pill,
  Root,
  Section,
  Summary,
} as const;

type EntryProps = {
  children?: ReactNode;
  isDirectLine?: boolean;
  name: string;
  number?: string;
  onOpen: () => void;
  state?: string | null;
  years?: string | null;
};

type FactsProps = { facts: ReadonlyArray<ReportFact>; look: FactsLook };

type FamilyProps = { children: ReactNode; link: ReactNode; title: string };

type LinkProps = { onOpen: () => void; text: string };

type NoteProps = { text: string; tone?: NoteTone };

type PartProps = { children: ReactNode };

type PeopleProps = { children: ReactNode; order?: PeopleOrder };

type PersonProps = { children: ReactNode; name: string; onOpen: () => void };

type ReportFact = { label: string; text: string };

type RootLook = { look: ReportLook };

type RootProps = PartProps & RootLook;

type SectionProps = { children: ReactNode; title: string };

type TextProps = { text: string };
