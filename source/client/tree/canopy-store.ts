import type { Reach } from '#source/client/app/view-state';
import type { CanopyLayout, LimbKind } from '#source/client/tree/canopy-types';
import { currentLayout, setCurrentLayout } from '#source/client/tree/layout-store';

const nothingChosen = {
  closedEarlier: new Set<string>(),
  filtersKey: '',
  reach: null,
  rootId: null,
};
const chosen: ChosenBuds = { ...nothingChosen, isOpenByKey: new Map() };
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

export function forgetBuds(): void {
  Object.assign(chosen, { ...nothingChosen, isOpenByKey: new Map() });
}

export function keepBudsFor(filters: BudFilters): void {
  const { filtersKey, isOpenByKey, reach, rootId } = chosen;
  if (rootId !== filters.rootId) {
    forgetBuds();
  } else if (reach !== filters.reach || filtersKey !== filters.filtersKey) {
    const openBuds = [...isOpenByKey].filter(([, isOpen]) => isOpen);
    const closedKeys = [...isOpenByKey].flatMap(([key, isOpen]) => (isOpen ? [] : [key]));
    const closedBefore = [...chosen.closedEarlier].filter((key) => !isOpenByKey.has(key));
    chosen.isOpenByKey = new Map(openBuds);
    chosen.closedEarlier = new Set(
      reach === filters.reach ? [closedBefore, closedKeys].flat() : [],
    );
  }
  Object.assign(chosen, filters);
}

export function keptBuds(): ChosenBuds {
  return { ...chosen, isOpenByKey: new Map(chosen.isOpenByKey) };
}

export function restoreBuds(kept: ChosenBuds): void {
  Object.assign(chosen, kept);
}

export function setCurrentCanopy(next: CanopyLayout): void {
  canopy = next;
  setCurrentLayout(next);
}

export function wasClosedEarlier(key: string): boolean {
  return chosen.closedEarlier.has(key);
}

export type BudFilters = { filtersKey: string; reach: Reach; rootId: string };

export type ChosenBuds = {
  closedEarlier: ReadonlySet<string>;
  filtersKey: string;
  isOpenByKey: Map<string, boolean>;
  reach: Reach | null;
  rootId: string | null;
};
