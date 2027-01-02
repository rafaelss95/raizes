import { useCallback, useSyncExternalStore } from 'react';
import type { Store } from '#source/client/app/store';

export function useStore<T>(store: Store<T>): T {
  return useStoreValue(store, (value) => value);
}

export function useStoreValue<T, Selected>(
  store: Store<T>,
  select: (value: T) => Selected,
): Selected {
  const subscribe = useCallback((listener: () => void) => store.subscribe(listener), [store]);
  return useSyncExternalStore(
    subscribe,
    () => select(store.current()),
    () => select(store.first()),
  );
}
