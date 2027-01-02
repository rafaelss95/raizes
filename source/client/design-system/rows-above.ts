import type { RefObject } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';

export const PAGE_LENGTH = 40;
const ROWS_ABOVE_CHOSEN = 20;
export const SCREENS_AHEAD = 2;

export function useRowsAbove(chosenIndex: number): RowsAbove {
  const gap = useRef<HTMLDivElement>(null);
  const nearest = Math.max(0, chosenIndex - ROWS_ABOVE_CHOSEN);
  const [asked, setAsked] = useState(nearest);
  const start = Math.min(asked, nearest);
  return {
    gap,
    handleClose: (isOpen): void => {
      if (!isOpen) {
        setAsked(nearest);
      }
    },
    handleScroll: ({ clientHeight, scrollTop }): void => {
      const gapHeight = gap.current?.offsetHeight ?? 0;
      const missingHeight = gapHeight + clientHeight * SCREENS_AHEAD - scrollTop;
      if (start > 0 && missingHeight > 0) {
        const missingRows = Math.ceil((missingHeight * start) / Math.max(1, gapHeight));
        setAsked(Math.max(0, start - Math.max(PAGE_LENGTH, missingRows)));
      }
    },
    handleTyping: (): void => setAsked(0),
    start,
  };
}

export function useGap({ gap, start }: RowsAbove): void {
  const drawn = useRef<DrawnGap | null>(null);
  useLayoutEffect(() => {
    const list = gap.current?.parentElement;
    if (gap.current == null || list == null) {
      return;
    }
    const before = drawn.current;
    const height =
      before == null
        ? start * rowHeight(list)
        : heightAfter(start, before.height - addedHeight(list, before.start - start));
    gap.current.style.setProperty('height', `${String(height)}px`);
    if (before != null) {
      const moved = height + addedHeight(list, before.start - start) - before.height;
      Object.assign(list, { scrollTop: list.scrollTop + moved });
    }
    drawn.current = { height, start };
  }, [gap, start]);
}

function addedHeight({ children }: HTMLElement, rowCount: number): number {
  const first = children.item(1);
  const next = children.item(rowCount + 1);
  return first instanceof HTMLElement && next instanceof HTMLElement
    ? next.offsetTop - first.offsetTop
    : 0;
}

function heightAfter(start: number, height: number): number {
  return start === 0 ? 0 : Math.max(0, height);
}

function rowHeight(list: HTMLElement): number {
  const rowCount = list.children.length - 1;
  return addedHeight(list, rowCount - 1) / Math.max(1, rowCount - 1);
}

type DrawnGap = { height: number; start: number };

export type RowsAbove = {
  gap: RefObject<HTMLDivElement | null>;
  handleClose: (isOpen: boolean) => void;
  handleScroll: (list: ScrolledList) => void;
  handleTyping: () => void;
  start: number;
};

type ScrolledList = { clientHeight: number; scrollTop: number };
