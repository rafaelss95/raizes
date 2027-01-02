import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AreaMap } from '#source/client/design-system/area-map';
import type { DeskAreas, PageMoves } from '#source/client/scenes/book-preview/page-moves';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { BookStage } from '#source/client/design-system/book-stage';
import { noop } from '#source/client/design-system/noop';
import { PageArrivals } from '#source/client/scenes/book-preview/page-arrivals';
import {
  gatheredMoves,
  grownMoves,
  settledMoves,
} from '#source/client/scenes/book-preview/page-moves';
import { finishGathering } from '#source/client/scenes/book/book-making';
import { bookOrder } from '#source/client/scenes/book/book-types';

export enum DeskArea {
  DESK = 'desk',
  FILM = 'film',
  LAYER = 'layer',
}

const startingMoves: ShownMoves = { isCovered: false, labels: new Map(), pages: new Map() };

export function slotArea(part: BookPart): string {
  return `slot-${part}`;
}

export function usePageMoves({ areas, chosen, stage }: PageDesk): MovingPages {
  const [moves, setMoves] = useState(startingMoves);
  const [arrivals] = useState(() => new PageArrivals());
  const isChoosing = stage === BookStage.CHOICES;
  const isGathering = stage === BookStage.GATHERING;
  const settledParts = useRef<ReadonlySet<BookPart> | null>(null);
  const start = useCallback(
    (next: PageMoves, isCovered: boolean, onRest: (() => void) | null = null) => {
      arrivals.start(next.pages.keys(), onRest);
      setMoves({ ...next, isCovered });
    },
    [arrivals],
  );
  useLayoutEffect(() => {
    if (!isChoosing) {
      return noop;
    }
    const settle = (): void => {
      const before = settledParts.current;
      settledParts.current = chosen;
      const moved = settledMoves({
        areas: deskAreas(areas),
        before,
        chosen,
        isMoving: (name) => arrivals.isMoving(name),
      });
      start(moved, false);
    };
    settle();
    return areas.watch(DeskArea.DESK, settle);
  }, [areas, arrivals, chosen, isChoosing, start]);
  useLayoutEffect(() => {
    if (isGathering) {
      const film = areas.areaOf(DeskArea.FILM, DeskArea.LAYER);
      start(gatheredMoves(chosen, film), false, () =>
        start(grownMoves(chosen, film), true, finishGathering),
      );
    }
  }, [areas, chosen, isGathering, start]);
  useEffect(() => finishGathering, []);
  return { moves, onArrive: useCallback((name) => arrivals.arrived(name), [arrivals]) };
}

function deskAreas(areas: AreaMap): DeskAreas {
  const slots = bookOrder.map(
    (part) => [part, areas.areaOf(slotArea(part), DeskArea.LAYER)] as const,
  );
  return { desk: areas.areaOf(DeskArea.DESK, DeskArea.LAYER), slots: new Map(slots) };
}

type MovingPages = { moves: ShownMoves; onArrive: (name: string) => void };

type PageCover = { isCovered: boolean };

type PageDesk = { areas: AreaMap; chosen: ReadonlySet<BookPart>; stage: BookStage };

type ShownMoves = PageCover & PageMoves;
