import { useReducedMotion } from 'motion/react';
import { useCallback, useSyncExternalStore } from 'react';

const SMALL_SCREEN_QUERY = '(width <= 45rem)';

export function useMotionReduced(): boolean {
  return useReducedMotion() === true;
}

export function useSmallScreen(): boolean {
  return useMediaQuery(SMALL_SCREEN_QUERY);
}

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const list = matchMedia(query);
      list.addEventListener('change', listener);
      return (): void => list.removeEventListener('change', listener);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches);
}
