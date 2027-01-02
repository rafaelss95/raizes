import type { MotionValue } from 'motion/react';
import { useMotionValue } from 'motion/react';
import { useCallback, useSyncExternalStore } from 'react';

export function useNumber(start: number): MovingNumber {
  return useMotionValue(start);
}

export function useSeen<T>(moving: MovingNumber, read: (value: number) => T): T {
  const subscribe = useCallback((listener: () => void) => moving.on('change', listener), [moving]);
  return useSyncExternalStore(subscribe, () => read(moving.get()));
}

export type MovingNumber = MotionValue<number>;
