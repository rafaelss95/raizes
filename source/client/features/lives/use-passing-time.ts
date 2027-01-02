import type { RefObject } from 'react';
import { useRef, useState } from 'react';
import { useFrames } from '#source/client/design-system/use-frames';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const LONGEST_FRAME_IN_MILLISECONDS = 50;
const PIXELS_PER_MILLISECOND = 0.11;
const STILL_STEP_SHARE = 0.05;
const TOUCHED_IN_PIXELS = 4;

export function usePassingTime(scroller: RefObject<HTMLElement | null>): PassingTime {
  const top = useRef(0);
  const isStill = useMotionReduced();
  const [isPlaying, setIsPlaying] = useState(false);
  const moveTo = (element: HTMLElement, place: number): void => {
    top.current = place;
    element.scrollTo({ behavior: 'instant', top: place });
  };
  useFrames((_now, elapsed) => {
    const { current: element } = scroller;
    if (!isPlaying || element == null) {
      return;
    }
    const isTouched = Math.abs(element.scrollTop - top.current) > TOUCHED_IN_PIXELS;
    if (isTouched || top.current >= rangeOf(element)) {
      setIsPlaying(false);
      return;
    }
    const passed = Math.min(elapsed, LONGEST_FRAME_IN_MILLISECONDS);
    moveTo(element, top.current + passed * PIXELS_PER_MILLISECOND);
  });
  return {
    isPlaying,
    pause: () => setIsPlaying(false),
    play: (isAtEnd): void => {
      const { current: element } = scroller;
      if (element != null) {
        const step = isStill ? rangeOf(element) * STILL_STEP_SHARE : 0;
        moveTo(element, isAtEnd ? 0 : element.scrollTop + step);
        setIsPlaying(!isStill);
      }
    },
  };
}

function rangeOf({ clientHeight, scrollHeight }: HTMLElement): number {
  return scrollHeight - clientHeight;
}

type PassingTime = { isPlaying: boolean; pause: () => void; play: (isAtEnd: boolean) => void };
