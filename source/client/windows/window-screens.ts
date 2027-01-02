import type { ReactNode } from 'react';
import type { WindowName } from '#source/client/app/open-windows';
import type { CloseGuard } from '#source/client/design-system/window-frame';
import { Store } from '#source/client/app/store';

const guards = new Map<WindowName, () => boolean>();
export const instantWindows = new Store<ReadonlySet<WindowName>>(new Set());
export const sceneNames = new Set<WindowName>();
export const screens = new Store<ReadonlyMap<WindowName, WindowScreen>>(new Map());

export function guardWindow(name: WindowName, canClose: CloseGuard): void {
  if (canClose == null) {
    guards.delete(name);
  } else {
    guards.set(name, canClose);
  }
}

export function mayCloseWindow(name: WindowName): boolean {
  return guards.get(name)?.() !== false;
}

export type ScreenProps = { onClose: () => void; value: string };

export type WindowScreen = (props: ScreenProps) => ReactNode;
