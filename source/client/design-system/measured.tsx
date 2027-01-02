import type { ReactNode } from 'react';
import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { useLayoutEffect, useRef, useState } from 'react';
import { noop } from '#source/client/design-system/noop';

const PIXELS_IN_REM = 16;

export function Measured(props: MeasuredProps): ReactNode {
  const place = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = place.current;
    if (element == null) {
      return noop;
    }
    const measure = (): void => setWidth(widthInSteadyPixels(element));
    measure();
    addEventListener('resize', measure);
    return (): void => removeEventListener('resize', measure);
  }, []);
  return <div ref={place}>{width == null ? null : props.children(width)}</div>;
}

function widthInSteadyPixels(element: HTMLElement): number {
  const { fontSize } = getComputedStyle(document.documentElement);
  const pixelsInRem = numberOrNull(fontSize.replace('px', '')) ?? PIXELS_IN_REM;
  return (element.clientWidth * PIXELS_IN_REM) / pixelsInRem;
}

type MeasuredProps = { children: (width: number) => ReactNode };
