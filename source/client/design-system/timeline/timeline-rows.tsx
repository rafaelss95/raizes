import type { ReactNode, RefObject } from 'react';
import {
  div as MovingBox,
  h3 as MovingHeading,
  li as MovingItem,
  p as MovingText,
} from 'motion/react-m';
import { Fragment, use, useLayoutEffect } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReducedAtStart } from '#source/client/design-system/use-screen';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

export enum FactPeople {
  COUPLE = 'couple',
  ONE = 'one',
}

export enum FactLook {
  HIGHLIGHTED = 'highlighted',
  PLAIN = 'plain',
}

const SEEN_MARGIN = '0px 0px -18% 0px';
const below = { opacity: 0, transform: 'translateY(0.875rem)' };
const risen = { opacity: 1, transform: 'translateY(0rem)' };
const rise = {
  opacity: { duration: 0.52, ease: gentleEasing },
  transform: { duration: 0.62, ease: smoothEasing },
};
const still = { duration: 0 };

export function TimelineYears({ children, count, onGrow }: TimelineYearsProps): ReactNode {
  useLayoutEffect(() => onGrow(count), [count, onGrow]);
  return (
    <ol className="timeline-years" data-part="timeline-years">
      {children}
    </ol>
  );
}

export function TimelineYear({ children, gap, label, passed }: TimelineYearProps): ReactNode {
  return (
    <YearRow gap={gap}>
      {passed == null ? null : <RisingText className="years-passed">{passed}</RisingText>}
      <YearLabel look="year">{label}</YearLabel>
      <ul className="year-facts">{children}</ul>
    </YearRow>
  );
}

export function TimelineEnd(props: TimelineEndProps): ReactNode {
  const { animate, transition, viewport, whileInView } = useRise();
  return (
    <YearRow gap={props.gap}>
      <YearLabel look="now">{props.label}</YearLabel>
      <MovingBox
        animate={animate}
        className="timeline-end"
        initial={below}
        transition={transition}
        viewport={viewport}
        whileInView={whileInView}
      >
        <Words className="timeline-end-text" tag={WordsTag.PARAGRAPH}>
          {props.children}
        </Words>
        {props.action}
      </MovingBox>
    </YearRow>
  );
}

export function TimelineFact(props: TimelineFactProps): ReactNode {
  const { animate, transition, viewport, whileInView } = useRise();
  return (
    <MovingItem
      animate={animate}
      className="fact"
      data-look={props.look}
      data-part="fact"
      data-people={props.people}
      initial={below}
      transition={transition}
      viewport={viewport}
      whileInView={whileInView}
    >
      {props.note == null ? null : (
        <Words className="same-day" tag={WordsTag.PARAGRAPH}>
          {props.note}
        </Words>
      )}
      <Pressable
        className="fact-person"
        menuTarget={props.menuTarget}
        onPress={props.onPress}
        part="fact-person"
      >
        <span className="portraits" data-part="portraits">
          {props.portraits}
        </span>
        <span className="fact-text">
          <span>{props.children}</span>
          <FactDetails details={props.details} />
        </span>
      </Pressable>
      {props.source}
    </MovingItem>
  );
}

export function FactName(props: FactNameProps): ReactNode {
  return (
    <Words className="fact-name" tag={WordsTag.NAME}>
      {props.children}
    </Words>
  );
}

export function FactSource({ children, onPress }: FactSourceProps): ReactNode {
  return (
    <div className="fact-source">
      <Pressable className="fact-book" onPress={onPress} part="fact-book">
        {children}
      </Pressable>
    </div>
  );
}

function FactDetails({ details }: FactDetailsProps): ReactNode {
  return (
    <Words className="fact-detail" tag={WordsTag.NOTE}>
      {details.map((detail, index) => (
        <Fragment key={detail}>
          {index === 0 ? null : ' '}
          <span className="fact-detail-part">
            {detail}
            {index < details.length - 1 ? ' ·' : ''}
          </span>
        </Fragment>
      ))}
    </Words>
  );
}

function RisingText({ children, className }: RisingTextProps): ReactNode {
  const { animate, transition, viewport, whileInView } = useRise();
  return (
    <MovingText
      animate={animate}
      className={className}
      initial={below}
      transition={transition}
      viewport={viewport}
      whileInView={whileInView}
    >
      {children}
    </MovingText>
  );
}

function YearLabel({ children, look }: YearLabelProps): ReactNode {
  const { animate, transition, viewport, whileInView } = useRise();
  return (
    <MovingHeading
      animate={animate}
      className="year-label"
      data-look={look}
      data-part="year-label"
      initial={below}
      transition={transition}
      viewport={viewport}
      whileInView={whileInView}
    >
      {children}
    </MovingHeading>
  );
}

function YearRow({ children, gap }: YearRowProps): ReactNode {
  const row = useStyleProperties<HTMLLIElement>({ '--gap': `${String(gap)}px` });
  return (
    <li className="timeline-year" data-part="timeline-year" ref={row}>
      {children}
    </li>
  );
}

function useRise(): Rise {
  const isStill = useMotionReducedAtStart();
  const root = use(WindowBodyContext);
  return {
    animate: isStill ? risen : below,
    transition: isStill ? still : rise,
    viewport: { margin: SEEN_MARGIN, once: true, root },
    whileInView: risen,
  };
}

type FactDetailsProps = { details: ReadonlyArray<string> };

type FactNameProps = { children: ReactNode };

type FactPerson = {
  details: ReadonlyArray<string>;
  menuTarget: string;
  onPress: () => void;
  portraits: ReactNode;
};

type FactSourceProps = { children: ReactNode; onPress: () => void };

type Rise = {
  animate: typeof below;
  transition: typeof rise | typeof still;
  viewport: RiseViewport;
  whileInView: typeof risen;
};

type RiseViewport = { margin: string; once: boolean; root: RefObject<HTMLDivElement | null> };

type RisingTextProps = { children: ReactNode; className: string };

type TimelineEndContent = { action: ReactNode; children: ReactNode };

type TimelineEndProps = TimelineEndContent & TimelineYearPlace;

type TimelineFactLook = {
  children: ReactNode;
  look: FactLook;
  note: string | null;
  people: FactPeople;
  source: ReactNode;
};

type TimelineFactProps = FactPerson & TimelineFactLook;

type TimelineYearContent = { children: ReactNode; passed: string | null };

type TimelineYearPlace = { gap: number; label: string };

type TimelineYearProps = TimelineYearContent & TimelineYearPlace;

type TimelineYearsProps = { children: ReactNode; count: number; onGrow: (count: number) => void };

type YearLabelProps = { children: ReactNode; look: string };

type YearRowProps = { children: ReactNode; gap: number };
