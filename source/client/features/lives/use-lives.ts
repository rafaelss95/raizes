import type { RefObject } from 'react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { LifeSpan } from '#source/client/scenes/lives/life-spans';
import { useElementSize } from '#source/client/design-system/use-element-size';
import { usePassingTime } from '#source/client/features/lives/use-passing-time';
import { clamp } from '#source/client/motion/easing';
import { laneLives } from '#source/client/scenes/lives/life-lanes';
import { currentYear } from '#source/client/scenes/lives/life-spans';
import { drawLives, lifeAt } from '#source/client/scenes/lives/lives-drawing';

const YEARS_BEFORE = 10;
const YEARS_IN_STEP = 10;

export function useLives(spans: ReadonlyArray<LifeSpan>): LivesParts {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scroller = useRef<HTMLElement>(null);
  const { isPlaying, pause, play } = usePassingTime(scroller);
  const size = useElementSize(canvas);
  const lanes = useMemo(() => laneLives(spans), [spans]);
  const last = currentYear();
  const [oldest = null] = spans;
  const first = (oldest?.from ?? last) - YEARS_BEFORE;
  const [year, setYear] = useState(first);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const isAtEnd = Math.round(year) >= last;
  useLayoutEffect(() => {
    if (canvas.current != null && size.width > 0) {
      drawLives(canvas.current, { chosenId, lanes, last, year });
    }
  }, [chosenId, lanes, last, size, year]);
  return {
    canvas,
    chosenId,
    handlePlay: (): void => {
      setChosenId(null);
      if (isPlaying) {
        pause();
      } else {
        play(isAtEnd);
      }
    },
    handlePoint: (point): void => {
      pause();
      setChosenId(lifeAt(lanes, { point, size, year }));
    },
    handleScroll: (share): void => setYear(first + clamp(share) * (last - first)),
    isAtEnd,
    isPlaying,
    scroller,
    stepCount: Math.ceil((last - first) / YEARS_IN_STEP),
    year: Math.round(year),
  };
}

type LivesParts = {
  canvas: RefObject<HTMLCanvasElement | null>;
  chosenId: string | null;
  handlePlay: () => void;
  handlePoint: (point: ScreenPoint) => void;
  handleScroll: (share: number) => void;
  isAtEnd: boolean;
  isPlaying: boolean;
  scroller: RefObject<HTMLElement | null>;
  stepCount: number;
  year: number;
};

type ScreenPoint = { x: number; y: number };
