export function afterPaint(action: () => void, signal: AbortSignal): void {
  requestAnimationFrame(() => {
    setTimeout(() => {
      if (!signal.aborted) {
        action();
      }
    }, 0);
  });
}
