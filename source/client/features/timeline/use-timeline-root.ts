import type { RefObject } from 'react';
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { MovingNumber } from '#source/client/design-system/use-number';
import type { GrownRoot } from '#source/client/scenes/timeline/root-drawing';
import type { TimelineYear } from '#source/client/scenes/timeline/timeline-years';
import { useElementSize } from '#source/client/design-system/use-element-size';
import { useNumber } from '#source/client/design-system/use-number';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { grownRoot, ungrownRoot } from '#source/client/scenes/timeline/root-drawing';
import { measuredYears, pageShape } from '#source/client/scenes/timeline/timeline-measures';

const END_TOLERANCE = 4;
const REACHED_SHARE = 0.72;
const YEAR_SHARE = 0.5;

export function useTimelineRoot(years: ReadonlyArray<TimelineYear>): TimelineRootState {
  const page = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const isStill = useMotionReduced();
  const { width } = useElementSize(page);
  const [shownCount, setShownCount] = useState(0);
  const [drawn, setDrawn] = useState<DrawnRoot>({ root: ungrownRoot, width: 0 });
  const currentYear = useNumber(-1);
  const visibleUntil = useNumber(0);
  const handleScroll = (): void => {
    if (scroll.current == null) {
      return;
    }
    const { clientHeight, scrollHeight, scrollTop } = scroll.current;
    const isAtEnd = scrollTop + clientHeight >= scrollHeight - END_TOLERANCE;
    visibleUntil.set(
      isStill || isAtEnd ? Number.MAX_SAFE_INTEGER : scrollTop + clientHeight * REACHED_SHARE,
    );
    const middle = scrollTop + clientHeight * YEAR_SHARE;
    currentYear.set(drawn.root.yearTops.findLastIndex((top) => top < middle));
  };
  const followDrawing = useEffectEvent(handleScroll);
  const grow = useEffectEvent((): void => {
    if (page.current == null || width === 0) {
      return;
    }
    const known = drawn.width === width ? drawn.root : ungrownRoot;
    const measured = measuredYears(page.current, years, known.yearTops.length);
    if (measured.length > 0) {
      const shape = pageShape(width);
      const bottom = Math.round(listBottom(page.current));
      const yearCount = years.length + 1;
      const root = grownRoot(known, { ...shape, bottom, yearCount, years: measured });
      setDrawn({ root, width });
    }
  });
  useLayoutEffect(() => grow(), [shownCount, width]);
  useLayoutEffect(() => followDrawing(), [drawn]);
  return {
    currentYear,
    handleScroll,
    onGrow: setShownCount,
    page,
    root: drawn.root,
    scroll,
    visibleUntil,
    width,
  };
}

function listBottom(page: HTMLElement): number {
  const list = page.querySelector('[data-part="timeline-years"]') ?? page;
  return list.getBoundingClientRect().bottom - page.getBoundingClientRect().top;
}

type DrawnRoot = { root: GrownRoot; width: number };

type TimelineRootState = {
  currentYear: MovingNumber;
  handleScroll: () => void;
  onGrow: (count: number) => void;
  page: RefObject<HTMLDivElement | null>;
  root: GrownRoot;
  scroll: RefObject<HTMLDivElement | null>;
  visibleUntil: MovingNumber;
  width: number;
};
