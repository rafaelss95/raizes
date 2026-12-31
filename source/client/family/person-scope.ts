import { branchesOf } from '#source/client/family/branches';
import { childIds, partnerIds } from '#source/client/family/relatives';

export function scopeOf(id: string): ReadonlyArray<string> {
  return branchesOf(id) ?? firstBranches([partnerIds(id), childIds(id)]);
}

function firstBranches(circles: ReadonlyArray<ReadonlyArray<string>>): ReadonlyArray<string> {
  for (const circle of circles) {
    const branches = new Set(circle.flatMap((id) => branchesOf(id) ?? []));
    if (branches.size > 0) {
      return [...branches];
    }
  }
  return [];
}
