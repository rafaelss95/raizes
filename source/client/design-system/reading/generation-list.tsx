import type { ReactNode } from 'react';
import { classNames } from '#source/client/design-system/class-names';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum GroupSide {
  FATHER = 'father',
  MOTHER = 'mother',
  ROOT = 'root',
}

const sideClasses = {
  [GroupSide.FATHER]: 'family-group father',
  [GroupSide.MOTHER]: 'family-group mother',
  [GroupSide.ROOT]: 'family-group root',
} satisfies Record<GroupSide, string>;

export function GenerationIndex({ children, label }: GenerationIndexProps): ReactNode {
  return (
    <nav aria-label={label} className="index">
      {children}
    </nav>
  );
}

export function GenerationLink({ children, isCurrent, level }: GenerationLinkProps): ReactNode {
  return (
    <button
      aria-current={isCurrent}
      className="generation-link reading-button"
      data-generation-link={level}
      type="button"
    >
      {children}
    </button>
  );
}

export function GenerationRows({ children }: GenerationRowsProps): ReactNode {
  return <div className="generations">{children}</div>;
}

export function GenerationSection(props: GenerationSectionProps): ReactNode {
  const { children, count, heading, level } = props;
  return (
    <section className="generation" data-element={`generation-${String(level)}`} data-level={level}>
      <header className="generation-head">
        <h2 className="generation-title">{heading}</h2>
        <span className="generation-count">{count}</span>
      </header>
      <div className="family-groups">{children}</div>
    </section>
  );
}

export function PeopleGroup(props: PeopleGroupProps): ReactNode {
  const group = useStyleProperties<HTMLDivElement>({
    '--column-count': String(props.columnCount),
    '--mobile-column-count': String(props.mobileColumnCount),
  });
  return (
    <div className={sideClasses[props.side]} ref={group}>
      <Words className="family-group-title" tag={WordsTag.HEADING_3}>
        {props.title}
        {props.origin == null ? null : (
          <Words className="family-group-origin" tag={WordsTag.NOTE}>
            {props.origin}
          </Words>
        )}
      </Words>
      <div className="family-group-people">{props.children}</div>
    </div>
  );
}

export function PersonLine({ children }: PersonLineProps): ReactNode {
  return (
    <Words className="person-line" tag={WordsTag.NOTE}>
      {children}
    </Words>
  );
}

export function PersonRow(props: PersonRowProps): ReactNode {
  return (
    <button
      className={classNames('person reading-button', props.isDirect && 'direct')}
      data-person-row={props.personId}
      title={props.title}
      type="button"
    >
      {props.picture}
      <span className="person-text">
        <Words className="person-name" tag={WordsTag.NAME}>
          {props.name}
        </Words>
        {props.children}
      </span>
    </button>
  );
}

type GenerationIndexProps = { children: ReactNode; label: string };

type GenerationLinkProps = { children: string; isCurrent: boolean | undefined; level: number };

type GenerationRowsProps = { children: ReactNode };

type GenerationSectionProps = {
  children: ReactNode;
  count: string;
  heading: string;
  level: number;
};

type PeopleGroupProps = {
  children: ReactNode;
  columnCount: number;
  mobileColumnCount: number;
  origin: string | null;
  side: GroupSide;
  title: string;
};

type PersonLineProps = { children: ReactNode };

type PersonRowProps = {
  children: ReactNode;
  isDirect: boolean;
  name: string;
  personId: string;
  picture: ReactNode;
  title: string;
};
