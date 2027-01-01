import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { Reach, viewState } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { releaseView } from '#source/client/controls/drawer-space';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { isOutsideBranches } from '#source/client/controls/person-filters';
import { isMatch } from '#source/client/controls/tree-matches';
import { allBranchIds } from '#source/client/family/branches';
import { family } from '#source/client/family/family-store';
import { newPeople } from '#source/client/family/new-items';
import { anyTrait, NewsState, traitCounts, TraitKind } from '#source/client/family/person-traits';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';
import { isFanView } from '#source/client/views/shown-view';

export function changeFilter(change: () => void): void {
  if (isFanView()) {
    releaseView();
    applyChange(change);
    pageAction('highlightFanFamilies')();
    pageAction('updateHighlight')();
    updateAddress();
  } else {
    pageAction('redrawWithMotion')(() => applyChange(change));
  }
  updateFiltersBadge();
  tellNobodyMatches();
}

export function resetFilters(): void {
  changeFilter(() => {
    pageAction('clearFanFamily')();
    viewState.branches = allBranchIds();
    viewState.confirmations = openingConfirmations;
    viewState.reach = Reach.DIRECT;
    viewState.traits = anyTrait;
  });
}

function applyChange(change: () => void): void {
  change();
  newPeople.refresh();
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
  pageAction('syncControls')();
}

function tellNobodyMatches(): void {
  if (family().people.some(({ id }) => isMatch(id) && !isOutsideBranches(id))) {
    return;
  }
  const newCount = traitCounts(TraitKind.NEWS).get(NewsState.NEW) ?? 0;
  const isNewsAsked = viewState.traits[TraitKind.NEWS]?.includes(NewsState.NEW) === true;
  const text = newCount === 0 && isNewsAsked ? newcomerTexts.nobody : controlsCopy.nobodyMatches;
  pageAction('showToast')(text);
}
