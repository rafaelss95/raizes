import type { WindowName } from '#source/client/app/open-windows';
import { openWindows } from '#source/client/app/open-windows';

export function isFrontWindow(name: WindowName): boolean {
  return [...openWindows().keys()].at(-1) === name;
}
