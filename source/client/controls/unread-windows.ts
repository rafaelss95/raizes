const unread: UnreadWindows = { names: [] };

export function setUnreadWindows(names: ReadonlyArray<string>): void {
  unread.names = names;
}

export function unreadCountFor(names: ReadonlyArray<string>): number {
  return unread.names.filter((name) => names.includes(name)).length;
}

type UnreadWindows = { names: ReadonlyArray<string> };
