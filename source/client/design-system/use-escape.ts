import { useKeyCapture } from '#source/client/design-system/use-key-capture';

export function useEscape(onEscape: (() => void) | null): void {
  useKeyCapture((event) => {
    if (event.key === 'Escape' && onEscape != null) {
      event.stopImmediatePropagation();
      onEscape();
    }
  });
}
