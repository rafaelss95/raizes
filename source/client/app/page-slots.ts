import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Store } from '#source/client/app/store';
import { elementOf } from '#source/client/page/dom';

export enum PageSlot {
  BELL = 'bell',
  LEGEND = 'legend-place',
  MENU = 'menu',
}

export const pageSlots = new Store<PageSlots>(emptySlots());

export function emptySlots(): PageSlots {
  return { [PageSlot.BELL]: null, [PageSlot.LEGEND]: null, [PageSlot.MENU]: null };
}

export function fillSlot(name: PageSlot, content: ReactNode): void {
  const place = elementOf(name, HTMLElement);
  const isFocused = place.contains(document.activeElement);
  flushSync(() => pageSlots.change({ ...pageSlots.current(), [name]: content }));
  if (isFocused) {
    place.querySelector('button')?.focus({ preventScroll: true });
  }
}

type PageSlots = Readonly<Record<PageSlot, ReactNode>>;
