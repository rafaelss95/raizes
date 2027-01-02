import { Reach, viewState } from '#source/client/app/view-state';
import { chosenConfirmations } from '#source/client/controls/confirmation-filter';
import { changeFilter } from '#source/client/controls/filter-changes';
import { allBranchIds } from '#source/client/family/branches';
import { firmestFirst } from '#source/client/family/path-level';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { listedText } from '#source/client/texts/joined-text';

const reaches = new Map<string, Reach>(Object.values(Reach).map((reach) => [reach, reach]));

export function chooseBranches(branches: ReadonlyArray<string> | null): void {
  changeFilter(() => {
    viewState.branches = branches ?? allBranchIds();
  });
}

export function chooseConfirmations(levels: ReadonlyArray<string> | null): void {
  changeFilter(() => {
    viewState.confirmations = chosenConfirmations(levels ?? firmestFirst);
  });
}

export function chooseReach(reach: string): void {
  changeFilter(() => {
    viewState.reach = reaches.get(reach) ?? Reach.DIRECT;
  });
}

export function chosenBranchesText(
  branches: ReadonlyArray<NamedBranch>,
  chosen: ReadonlyArray<string>,
): string {
  if (chosen.length === branches.length) {
    return controlsCopy.allBranches;
  }
  const names = branches.flatMap(({ id, name }) => (chosen.includes(id) ? [name] : []));
  return listedText(names.toSorted());
}

type NamedBranch = { id: string; name: string };
