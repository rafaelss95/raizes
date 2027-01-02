import { Store } from '#source/client/app/store';

export const unreadWindows = new Store<ReadonlyArray<string>>([]);

export function setUnreadWindows(names: ReadonlyArray<string>): void {
  unreadWindows.change(names);
}

export function unreadCountFor(names: ReadonlyArray<string>): number {
  const wanted = new Set(names);
  return unreadWindows.current().filter((name) => wanted.has(name)).length;
}
