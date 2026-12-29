import type { Layout } from '#source/client/tree/layout-types';

export const viewTransform: ViewTransform = { scale: 1, x: 0, y: 0 };

let layout: Layout | null = null;

export function currentLayout(): Layout | null {
  return layout;
}

export function setCurrentLayout(next: Layout): void {
  layout = next;
}

export type ViewTransform = { scale: number; x: number; y: number };
