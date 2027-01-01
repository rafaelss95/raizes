import { viewState } from '#source/client/app/view-state';
import { isKeptByFilters } from '#source/client/controls/tree-matches';
import { branchesOf } from '#source/client/family/branches';

export function isOutsideBranches(id: string): boolean {
  const branches = branchesOf(id);
  return branches != null && !branches.some((branch) => viewState.branches.includes(branch));
}

export function isOutsideFilters(id: string): boolean {
  return isOutsideBranches(id) || !isKeptByFilters(id);
}
