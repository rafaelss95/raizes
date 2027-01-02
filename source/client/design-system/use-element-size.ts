import type { RefObject } from 'react';
import { useLayoutEffect, useState } from 'react';

const nothing: ElementSize = { height: 0, width: 0 };

export function useElementSize(reference: RefObject<HTMLElement | null>): ElementSize {
  const [size, setSize] = useState(nothing);
  useLayoutEffect(() => {
    const { current: element } = reference;
    if (element == null) {
      return;
    }
    const measure = (): void =>
      setSize((known) => {
        const { clientHeight, clientWidth } = element;
        return known.height === clientHeight && known.width === clientWidth
          ? known
          : { height: clientHeight, width: clientWidth };
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return (): void => observer.unobserve(element);
  }, [reference]);
  return size;
}

type ElementSize = { height: number; width: number };
