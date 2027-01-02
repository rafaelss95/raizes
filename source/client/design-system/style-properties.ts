import type { RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';

export function useStyleProperties<T extends HTMLElement>(
  properties: Readonly<Record<string, string>>,
): RefObject<T | null> {
  const reference = useRef<T>(null);
  useLayoutEffect(() => {
    for (const [name, value] of Object.entries(properties)) {
      reference.current?.style.setProperty(name, value);
    }
  });
  return reference;
}
