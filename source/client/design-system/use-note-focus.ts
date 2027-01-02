import type { RefObject } from 'react';
import { useEffect } from 'react';

export function useNoteFocus(note: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (note.current?.contains(document.activeElement) === false) {
      note.current.focus({ preventScroll: true });
    }
  });
}
