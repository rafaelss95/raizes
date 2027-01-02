import type { RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useWindowFrame } from '#source/client/design-system/window-frame';

export function useFirstFocus<T extends HTMLElement>(): RefObject<T | null> {
  const element = useRef<T>(null);
  useEffect(() => element.current?.focus({ preventScroll: true }), []);
  return element;
}

export function useFocusOnReturn(element: RefObject<HTMLElement | null>, isAway: boolean): void {
  const wasAway = useRef(false);
  useLayoutEffect(() => {
    if (wasAway.current && !isAway) {
      element.current?.focus({ preventScroll: true });
    }
    wasAway.current = isAway;
  }, [element, isAway]);
}

export function useKeys(answers: ReadonlyMap<string, () => void>): void {
  useEffect(() => {
    const answerKey = (event: KeyboardEvent): void => {
      const answer = answers.get(event.key);
      if (answer != null) {
        event.preventDefault();
        event.stopPropagation();
        answer();
      }
    };
    document.addEventListener('keydown', answerKey, { capture: true });
    return (): void => document.removeEventListener('keydown', answerKey, { capture: true });
  }, [answers]);
}

export function useWindowFocus(): () => void {
  const { name } = useWindowFrame();
  return () => {
    const shown = document.querySelector<HTMLElement>(`[data-element="${name}-modal"]`);
    shown?.focus({ preventScroll: true });
  };
}
