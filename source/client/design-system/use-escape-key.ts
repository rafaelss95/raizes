import { useEffect, useEffectEvent } from 'react';
import { noop } from '#source/client/design-system/noop';

export function useEscapeKey(isListening: boolean, onEscape: () => boolean): void {
  const answer = useEffectEvent(onEscape);
  useEffect(() => {
    if (!isListening) {
      return noop;
    }
    const closeByEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !event.defaultPrevented && answer()) {
        event.stopImmediatePropagation();
      }
    };
    document.addEventListener('keydown', closeByEscape, true);
    return (): void => document.removeEventListener('keydown', closeByEscape, true);
  }, [isListening]);
}
