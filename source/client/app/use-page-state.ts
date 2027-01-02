import { useSyncExternalStore } from 'react';
import type { OpenWindows, WindowName } from '#source/client/app/open-windows';
import type { ViewId, ViewState } from '#source/client/app/view-state';
import type { Family } from '#source/client/family/family-types';
import { openWindowsStore } from '#source/client/app/open-windows';
import { useStore, useStoreValue } from '#source/client/app/use-store';
import { viewChanges, viewState } from '#source/client/app/view-state';
import { family, familyChanges } from '#source/client/family/family-store';

export function useFamily(): Family {
  useStore(familyChanges);
  return family();
}

export function useIsOpen(name: WindowName): boolean {
  return useStoreValue(openWindowsStore, (names) => names.has(name));
}

export function useOpenWindows(): OpenWindows {
  return useStore(openWindowsStore);
}

export function useShownView(): ViewId | null {
  return useSyncExternalStore(
    (listener) => viewChanges.subscribe(listener),
    () => viewState.view,
    () => null,
  );
}

export function useViewState<T>(select: (state: ViewState) => T): T {
  return useStoreValue(viewChanges, () => select(viewState));
}
