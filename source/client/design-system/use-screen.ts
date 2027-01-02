import { useCallback, useState, useSyncExternalStore } from 'react';

const FREE_MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const SMALL_SCREEN_QUERY = '(width <= 45rem)';

export function useMotionReduced(): boolean {
  return !useMediaQuery(FREE_MOTION_QUERY);
}

export function useMotionReducedAtStart(): boolean {
  const isReduced = useMotionReduced();
  const [isReducedAtStart] = useState(() => isReduced);
  return isReducedAtStart;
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
