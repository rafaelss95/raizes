import type { ReactNode } from 'react';
import { h3 as MovingHeading } from 'motion/react-m';
import { useEntrance } from '#source/client/design-system/entrance';
import '#source/client/design-system/date-item.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum DayMood {
  FULL = 'full',
  QUIET = 'quiet',
}

const dayClasses = { [DayMood.FULL]: 'today', [DayMood.QUIET]: 'quiet today' } satisfies Record<
  DayMood,
  string
>;

export function DateList(props: DayPartProps): ReactNode {
  return <div className="date-list">{props.children}</div>;
}

export function DayCards(props: DayPartProps): ReactNode {
  return <article className="memories">{props.children}</article>;
}

export function DayPortraits(props: DayPartProps): ReactNode {
  return <div className="figures">{props.children}</div>;
}

export function DaySection(props: DaySectionProps): ReactNode {
  return (
    <section className={dayClasses[props.mood]}>
      <Words className="today-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      {props.children}
    </section>
  );
}

export function MonthSection(props: MonthSectionProps): ReactNode {
  return (
    <section className={props.hint == null ? 'month' : 'month without-date'}>
      <MonthTitle order={props.order}>{props.title}</MonthTitle>
      {props.hint == null ? null : (
        <Words className="without-date-hint" tag={WordsTag.PARAGRAPH}>
          {props.hint}
        </Words>
      )}
      {props.children}
    </section>
  );
}

function MonthTitle({ children, order }: MonthTitleProps): ReactNode {
  const { initial, rest, transition } = useEntrance(order);
  return (
    <MovingHeading animate={rest} className="month-title" initial={initial} transition={transition}>
      {children}
    </MovingHeading>
  );
}

type DayPartProps = { children: ReactNode };

type DaySectionProps = { children: ReactNode; mood: DayMood; title: string };

type MonthSectionProps = {
  children: ReactNode;
  hint?: string | undefined;
  order: number;
  title: string;
};

type MonthTitleProps = { children: ReactNode; order: number };
