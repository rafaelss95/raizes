import type { CanopyLayout, LimbKind } from '#source/client/tree/canopy-types';
import { currentLayout, setCurrentLayout } from '#source/client/tree/layout-store';

const chosen: ChosenBuds = { filtersKey: '', isOpenByKey: new Map() };
let canopy: CanopyLayout | null = null;

export function budKey(kind: LimbKind, id: string): string {
  return `${kind}:${id}`;
}

export function chosenBuds(): Map<string, boolean> {
  return chosen.isOpenByKey;
}

export function currentCanopy(): CanopyLayout | null {
  return currentLayout() === canopy ? canopy : null;
}

export function forgetBudsOfOtherFilters(filtersKey: string): void {
  if (chosen.filtersKey !== filtersKey) {
    chosen.filtersKey = filtersKey;
    chosen.isOpenByKey = new Map();
  }
}

export function setCurrentCanopy(next: CanopyLayout): void {
  canopy = next;
  setCurrentLayout(next);
}

type ChosenBuds = { filtersKey: string; isOpenByKey: Map<string, boolean> };
