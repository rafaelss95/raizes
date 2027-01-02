import { branchesOf } from '#source/client/family/branches';
import { childIds, partnerIds } from '#source/client/family/relatives';

export function scopeOf(id: string): ReadonlyArray<string> {
  return branchesOf(id) ?? firstBranches([partnerIds(id), childIds(id)]);
}

export function isOfBranches(id: string, branches: ReadonlyArray<string>): boolean {
  return scopeOf(id).some((branch) => branches.includes(branch));
}

export function managedBranches({ branches, personId }: BranchManager): ReadonlyArray<string> {
  if (branches.length > 0) {
    return branches;
  }
  return personId == null ? [] : scopeOf(personId);
}

function firstBranches(circles: ReadonlyArray<ReadonlyArray<string>>): ReadonlyArray<string> {
  for (const circleIds of circles) {
    const branches = new Set(circleIds.flatMap((id) => branchesOf(id) ?? []));
    if (branches.size > 0) {
      return [...branches];
    }
  }
  return [];
}

type BranchManager = { branches: ReadonlyArray<string>; personId: string | null };
