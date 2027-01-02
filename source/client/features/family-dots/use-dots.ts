import type { RefObject } from 'react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { DotChapter } from '#source/client/scenes/family-dots/dot-chapters';
import { useElementSize } from '#source/client/design-system/use-element-size';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { clamp } from '#source/client/motion/easing';
import { drawDots } from '#source/client/scenes/family-dots/dot-drawing';
import { dotFilm, nearestDot } from '#source/client/scenes/family-dots/dot-film';

export function useDots({ chapters, chosenId, onChoose, personId }: DotsInput): DotsParts {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scroller = useRef<HTMLElement>(null);
  const place = useRef(0);
  const isStill = useMotionReduced();
  const size = useElementSize(canvas);
  const film = useMemo(() => dotFilm(personId, chapters, size), [chapters, personId, size]);
  const [index, setIndex] = useState(0);
  const last = chapters.length - 1;
  const shownId = chosenId ?? (index === last ? personId : null);
  const draw = (): void => {
    if (canvas.current != null && size.width > 0) {
      const position = isStill ? Math.round(place.current) : place.current;
      drawDots(canvas.current, { chosenId: shownId, film, position });
    }
  };
  useLayoutEffect(draw);
  return {
    canvas,
    goTo: (next) =>
      scroller.current?.scrollTo({
        behavior: isStill ? 'auto' : 'smooth',
        top: next * scroller.current.clientHeight,
      }),
    index,
    onPoint: (point) => onChoose(nearestDot(film, index, point)),
    onScroll: (position): void => {
      place.current = clamp(position, 0, last);
      setIndex(Math.round(place.current));
      draw();
    },
    scroller,
  };
}

type DotsInput = {
  chapters: ReadonlyArray<DotChapter>;
  chosenId: string | null;
  onChoose: (id: string | null) => void;
  personId: string;
};

type DotsParts = {
  canvas: RefObject<HTMLCanvasElement | null>;
  goTo: (index: number) => void;
  index: number;
  onPoint: (point: ScreenPoint) => void;
  onScroll: (position: number) => void;
  scroller: RefObject<HTMLElement | null>;
};

type ScreenPoint = { x: number; y: number };
