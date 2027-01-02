import type { RefObject } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { noop } from '#source/client/design-system/noop';
import { PageState } from '#source/client/design-system/page-state';

export function usePaintedPage(paint: PaintPage, isNear: boolean): PaintedPage {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState(PageState.LOADING);
  const isWanted = isNear && state !== PageState.READY;
  const paintPage = useCallback(async (): Promise<void> => {
    if (canvas.current == null) {
      return;
    }
    try {
      const isWhole = await paint(canvas.current);
      setState(isWhole ? PageState.READY : PageState.FAILED);
    } catch {
      setState(PageState.FAILED);
    }
  }, [paint]);
  useEffect(() => {
    if (isWanted) {
      paintPage().catch(noop);
    }
  }, [isWanted, paintPage]);
  return {
    canvas,
    retry: (): void => {
      setState(PageState.LOADING);
      paintPage().catch(noop);
    },
    state,
  };
}

export type PaintPage = (canvas: HTMLCanvasElement) => Promise<boolean>;

type PaintedPage = {
  canvas: RefObject<HTMLCanvasElement | null>;
  retry: () => void;
  state: PageState;
};
