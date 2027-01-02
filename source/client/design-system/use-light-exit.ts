import type { RefObject } from 'react';
import { useIsPresent } from 'motion/react';
import { useLayoutEffect } from 'react';
import '#source/client/design-system/light-exit.css';

export function useLightExit(popup: RefObject<HTMLElement | null>): void {
  const isPresent = useIsPresent();
  useLayoutEffect(() => {
    const element = popup.current;
    if (element == null) {
      return;
    }
    if (isPresent) {
      delete element.dataset.leaving;
    } else {
      element.removeAttribute('inert');
      element.dataset.leaving = '';
    }
  }, [isPresent, popup]);
}
