import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import {
  confirmationsIn,
  everyLevel,
  hasEveryLevel,
} from '#source/client/controls/confirmation-filter';
import { changeFilter } from '#source/client/controls/filter-changes';
import { Multiselect, startMultiselects } from '#source/client/controls/multiselect';
import { allBranchIds } from '#source/client/family/branches';
import { family } from '#source/client/family/family-store';
import { confirmationsText, controlsCopy } from '#source/client/texts/controls-texts';
import { listedText } from '#source/client/texts/joined-text';

const selects = [
  new Multiselect('branches', {
    all: allBranchIds,
    choose: (branches): void => {
      changeFilter(() => {
        viewState.branches = branches;
      });
    },
    chosen: (): ReadonlyArray<string> => viewState.branches,
    text: (): string => chosenBranchesText(family().branches, viewState.branches),
  }),
  new Multiselect('confirmation', {
    all: (): ReadonlyArray<string> => everyLevel,
    choose: (levels): void => {
      changeFilter(() => {
        viewState.confirmations = confirmationsIn(levels.join(VALUE_SEPARATOR));
      });
    },
    chosen: (): ReadonlyArray<string> => viewState.confirmations,
    text: (): string =>
      hasEveryLevel() ? controlsCopy.allBranches : confirmationsText(viewState.confirmations),
  }),
];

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

export function startFilterSelects(): void {
  startMultiselects();
  for (const select of selects) {
    select.start();
  }
}

export function syncFilterSelects(): void {
  for (const select of selects) {
    select.sync();
  }
}

type NamedBranch = { id: string; name: string };
