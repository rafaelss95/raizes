import type { ReactNode } from 'react';
import { div as MovingBlock, p as MovingText } from 'motion/react-m';
import '#source/client/design-system/answer.css';
import { smoothEasing } from '#source/client/design-system/easing';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const STEP_IN_SECONDS = 0.09;
const rest = { opacity: 1, transform: 'translateY(0px)' };
const still = { duration: 0 };
const start = { opacity: 0, transform: 'translateY(12px)' };

export enum AnswerPart {
  ASIDE = 'aside',
  SENTENCE = 'sentence',
}

const partOrders = { [AnswerPart.ASIDE]: 1, [AnswerPart.SENTENCE]: 0 } satisfies Record<
  AnswerPart,
  number
>;
const partClasses = {
  [AnswerPart.ASIDE]: 'answer-aside',
  [AnswerPart.SENTENCE]: 'answer-sentence',
} satisfies Record<AnswerPart, string>;

function AnswerBlock(props: AnswerProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MovingBlock
      animate={rest}
      initial={isStill ? false : start}
      transition={isStill ? still : arriving(1)}
    >
      {props.children}
    </MovingBlock>
  );
}

function AnswerRoot(props: AnswerProps): ReactNode {
  return (
    <div aria-live="polite" className="answer" data-part="result">
      {props.children}
    </div>
  );
}

function AnswerSection(props: AnswerSectionProps): ReactNode {
  return (
    <section className="answer-section">
      <Words className="answer-section-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      {props.children}
    </section>
  );
}

function AnswerSections(props: AnswerProps): ReactNode {
  return (
    <div className="answer-sections" data-part="answer-sections">
      {props.children}
    </div>
  );
}

function AnswerText({ children, part }: AnswerTextProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MovingText
      animate={rest}
      className={partClasses[part]}
      data-part={part}
      initial={isStill ? false : start}
      transition={isStill ? still : arriving(partOrders[part])}
    >
      {children}
    </MovingText>
  );
}

function AnswerTitle(props: AnswerProps): ReactNode {
  return (
    <Words className="answer-title" tag={WordsTag.HEADING_3}>
      {props.children}
    </Words>
  );
}

function arriving(order: number): Arrival {
  return { delay: order * STEP_IN_SECONDS, duration: 0.48, ease: smoothEasing };
}

export const Answer = {
  Block: AnswerBlock,
  Root: AnswerRoot,
  Section: AnswerSection,
  Sections: AnswerSections,
  Text: AnswerText,
  Title: AnswerTitle,
} as const;

type AnswerProps = { children: ReactNode };

type AnswerSectionProps = { children: ReactNode; title: string };

type AnswerTextProps = { children: string; part: AnswerPart };

type Arrival = { delay: number; duration: number; ease: typeof smoothEasing };
