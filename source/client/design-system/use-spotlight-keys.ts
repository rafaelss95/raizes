import type { RefObject } from 'react';
import { useKeyCapture } from '#source/client/design-system/use-key-capture';

export function useSpotlightKeys({ note, onLeave, onNext }: SpotlightKeys): void {
  useKeyCapture((event) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      onLeave();
    } else if (event.key === 'Enter' && event.target === note.current) {
      onNext();
    }
  });
}

type SpotlightKeys = {
  note: RefObject<HTMLElement | null>;
  onLeave: () => void;
  onNext: () => void;
};
