import type { RefObject } from 'react';
import { useEffect, useLayoutEffect } from 'react';
import type { ReadingSession } from '#source/client/scenes/documents/reading-session';
import { useStore } from '#source/client/app/use-store';
import { scrollReading } from '#source/client/scenes/documents/reading-scroll';
import { selectedIds } from '#source/client/scenes/documents/text-places';

const SELECTION_WAIT_IN_MILLISECONDS = 350;

export function useReadingScroll(
  scroller: RefObject<HTMLElement | null>,
  { scrolls }: ReadingSession,
): void {
  const scroll = useStore(scrolls);
  useLayoutEffect(() => {
    if (scroller.current != null && scroll != null) {
      scrollReading(scroller.current, scroll);
    }
  }, [scroll, scroller]);
}

export function useSelectedText(
  scroller: RefObject<HTMLElement | null>,
  session: ReadingSession,
): void {
  useEffect(() => {
    let waiting: ReturnType<typeof setTimeout> | null = null;
    const waitSelection = (): void => {
      clearTimeout(waiting ?? undefined);
      waiting = setTimeout(() => {
        const ids = scroller.current == null ? [] : selectedIds(scroller.current);
        if (ids.length > 0) {
          session.choose(ids);
        }
      }, SELECTION_WAIT_IN_MILLISECONDS);
    };
    document.addEventListener('selectionchange', waitSelection);
    return (): void => {
      clearTimeout(waiting ?? undefined);
      document.removeEventListener('selectionchange', waitSelection);
    };
  }, [scroller, session]);
}
