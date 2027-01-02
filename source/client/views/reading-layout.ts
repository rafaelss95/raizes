import { family } from '#source/client/family/family-store';
import { setCurrentLayout } from '#source/client/tree/layout-store';
import { LayoutMode } from '#source/client/tree/layout-types';

export function applyReadingLayout(): void {
  setCurrentLayout({
    edges: [],
    mode: LayoutMode.READING,
    personIds: family().people.map((person) => person.id),
    positions: new Map(),
    worldHeight: 1,
    worldWidth: 1,
  });
}
