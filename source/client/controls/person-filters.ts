import { viewState } from '#source/client/app/view-state';
import { isKeptByConfirmation } from '#source/client/controls/confirmation-filter';
import { branchesOf } from '#source/client/family/branches';

export function isOutsideBranches(id: string): boolean {
  const branches = branchesOf(id);
  return branches != null && !branches.some((branch) => viewState.branches.includes(branch));
}

export function isOutsideFilters(id: string): boolean {
  return isOutsideBranches(id) || !isKeptByConfirmation(id);
}
