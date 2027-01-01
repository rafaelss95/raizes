import { viewState } from '#source/client/app/view-state';
import { isKeptByConfirmation } from '#source/client/controls/confirmation-filter';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import {
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';

export function visibleLevels(): ReadonlyMap<string, number> {
  return new Map([...generationLevels(viewState.rootId)].filter(([id]) => isInFilters(id)));
}

export function isInFilters(id: string): boolean {
  return isInBranches(id) && isKeptByConfirmation(id);
}

export function generationLevels(rootId: string): ReadonlyMap<string, number> {
  const levels = new Map([[rootId, 0]]);
  for (const [id, level] of levels) {
    const neighbors = [
      parentIds(id).map((parent) => ({ id: parent, level: level + 1 })),
      childIds(id).map((child) => ({ id: child, level: level - 1 })),
      partnerIds(id).map((partner) => ({ id: partner, level })),
      siblingsWithoutParents(id).map((sibling) => ({ id: sibling, level })),
    ].flat();
    for (const neighbor of neighbors) {
      if (levels.has(neighbor.id)) {
        continue;
      }
      levels.set(neighbor.id, neighbor.level);
    }
  }
  return levels;
}

function isInBranches(id: string): boolean {
  const { branches, rootId } = viewState;
  if (id === rootId || branches.length === allBranchIds().length) {
    return true;
  }
  const own = branchesOf(id);
  const reached = own ?? partnerIds(id).flatMap((partner) => branchesOf(partner) ?? []);
  return reached.some((branch) => branches.includes(branch));
}
