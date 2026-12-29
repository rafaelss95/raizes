import {
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';

export function trailTo(rootId: string, id: string): ReadonlyArray<string> {
  const trails = new Map<string, ReadonlyArray<string>>([[rootId, [rootId]]]);
  for (const [current, trail] of trails) {
    const neighbors = [
      parentIds(current),
      partnerIds(current),
      childIds(current),
      siblingsWithoutParents(current),
    ].flat();
    for (const neighbor of neighbors) {
      if (trails.has(neighbor)) {
        continue;
      }
      trails.set(neighbor, [...trail, neighbor]);
    }
  }
  return trails.get(id) ?? [id];
}
