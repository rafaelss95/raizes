const waiting = new Map<string, () => string>();

export function forgetContents(): void {
  waiting.clear();
}

export function laterContents(key: string, contentsHtml: () => string): string {
  waiting.set(key, contentsHtml);
  return `data-contents="${key}"`;
}

export function takenContents(key: string): string | null {
  const contentsHtml = waiting.get(key);
  waiting.delete(key);
  return contentsHtml?.() ?? null;
}
