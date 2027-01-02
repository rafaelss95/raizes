import type { TargetAndTransition, Transition } from 'motion/react';
import { lineEasing, springEasing } from '#source/client/design-system/easing';

const STEP_IN_SECONDS = 0.26;
const FIGURE_DELAY_IN_SECONDS = 0.2;
const GLOW_DELAY_IN_SECONDS = 0.3;
const LINE_DELAY_IN_SECONDS = 0.28;
const LINE_SECONDS = 0.38;

export function figureMotion({ isEnd, step }: MovingFigure): PathFigureMotion {
  const delay = FIGURE_DELAY_IN_SECONDS + step * STEP_IN_SECONDS;
  const glow = { delay: delay + GLOW_DELAY_IN_SECONDS, duration: 0.9, ease: 'easeOut' } as const;
  return {
    animate: { '--path-glow': 1, opacity: 1, transform: 'scale(1)' },
    initial: { '--path-glow': isEnd ? 0 : 1, opacity: 0, transform: 'scale(0.3)' },
    transition: { '--path-glow': glow, delay, duration: 0.48, ease: springEasing },
  };
}

export function lineMotion({ isDashed, isReversed, step }: MovingLine): PathLineMotion {
  const delay = LINE_DELAY_IN_SECONDS + step * STEP_IN_SECONDS;
  if (isDashed) {
    return {
      animate: { opacity: 1 },
      initial: { opacity: 0 },
      transition: { delay, duration: LINE_SECONDS, ease: 'linear' },
    };
  }
  return {
    animate: { pathLength: 1, pathOffset: 0 },
    initial: { pathLength: 0, pathOffset: isReversed ? 1 : 0 },
    transition: { delay, duration: LINE_SECONDS, ease: lineEasing },
  };
}

type MovingFigure = { isEnd: boolean; step: number };

type MovingLine = { isDashed: boolean; isReversed: boolean; step: number };

export type PathFigureMotion = PathLineMotion;

export type PathLineMotion = {
  animate: TargetAndTransition;
  initial: TargetAndTransition;
  transition: Transition;
};
