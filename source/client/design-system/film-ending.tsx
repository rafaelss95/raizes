import type { ReactNode, RefObject } from 'react';
import { p as MovingParagraph, span as MovingText } from 'motion/react-m';
import { AnimatedText } from '#source/client/design-system/animated-text';
import { smoothEasing } from '#source/client/design-system/easing';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced } from '#source/client/design-system/use-screen';

export enum FilmStage {
  ARRIVED = 'arrived',
  COUNTING = 'counting',
  FINISHED = 'finished',
  GREETING = 'greeting',
  READY = 'ready',
}

export enum SentenceLines {
  BALANCED = 'balanced',
  ONE = 'one',
  WIDE = 'wide',
}

const atOnce = { duration: 0 } as const;
const counted = { scale: 1 } as const;
const counting = { scale: 1.16 } as const;
const settling = { duration: 0.32, ease: smoothEasing } as const;

export function FilmEnding(props: FilmEndingProps): ReactNode {
  const { children, count, extra, fit, reference, sentence, stage } = props;
  const isOver = stage === FilmStage.READY || stage === FilmStage.FINISHED;
  const size = fit.size == null ? {} : { fontSize: fit.size };
  return (
    <div className="film-ending" data-part="film-ending" data-stage={stage} ref={reference}>
      <strong className="film-number" data-lit={isOver ? '' : undefined}>
        <Count count={count} />
      </strong>
      <MovingParagraph
        animate={size}
        className="film-sentence"
        data-lines={fit.lines}
        data-part="film-sentence"
        initial={size}
        transition={atOnce}
      >
        <AnimatedText text={sentence} />
      </MovingParagraph>
      <Words className="film-extra" tag={WordsTag.PARAGRAPH}>
        <AnimatedText text={extra} />
      </Words>
      {children}
    </div>
  );
}

function Count({ count }: CountProps): ReactNode {
  const isStill = useMotionReduced();
  return count == null ? null : (
    <MovingText
      animate={counted}
      className="film-count"
      initial={isStill ? false : counting}
      key={count}
      transition={settling}
    >
      {count}
    </MovingText>
  );
}

type CountProps = { count: number | null };

type EndingTexts = { extra: string; sentence: string };

type EndingView = {
  children: ReactNode;
  count: number | null;
  fit: SentenceFit;
  reference?: RefObject<HTMLDivElement | null> | undefined;
  stage: FilmStage;
};

type FilmEndingProps = EndingTexts & EndingView;

export type SentenceFit = { lines: SentenceLines; size: number | null };
