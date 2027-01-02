import type { RefObject } from 'react';
import { useEffect, useEffectEvent } from 'react';

export function useSpotlightKeys({ note, onLeave, onNext }: SpotlightKeys): void {
  const answerKey = useEffectEvent((event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      onLeave();
    } else if (event.key === 'Enter' && event.target === note.current) {
      onNext();
    }
  });
  useEffect(() => {
    const listening = new AbortController();
    const options = { capture: true, signal: listening.signal };
    document.addEventListener('keydown', (event) => answerKey(event), options);
    return (): void => listening.abort();
  }, []);
}

type SpotlightKeys = {
  note: RefObject<HTMLElement | null>;
  onLeave: () => void;
  onNext: () => void;
};
