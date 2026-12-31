import { branchesOf } from '#source/client/family/branches';
import { childIds, partnerIds } from '#source/client/family/relatives';

export function scopeOf(id: string): ReadonlyArray<string> {
  return branchesOf(id) ?? firstBranches([partnerIds(id), childIds(id)]);
}

export function sharesBranch(oneId: string, otherId: string): boolean {
  const own = new Set(scopeOf(oneId));
  return scopeOf(otherId).some((branch) => own.has(branch));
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
