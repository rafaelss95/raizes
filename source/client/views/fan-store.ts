import type { FanLayout } from '#source/client/views/fan-layout';
import { currentLayout, setCurrentLayout } from '#source/client/tree/layout-store';

let fan: FanLayout | null = null;

export function drawnFan(): FanLayout | null {
  return currentLayout() === fan ? fan : null;
}

export function setDrawnFan(layout: FanLayout): void {
  fan = layout;
  setCurrentLayout(layout);
}
