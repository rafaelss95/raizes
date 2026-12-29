import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { Reach, viewState } from '#source/client/app/view-state';
import { releaseView } from '#source/client/controls/drawer-space';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { syncLegendButtons } from '#source/client/controls/legend-filters';
import { allBranchIds } from '#source/client/family/branches';
import { elementOf } from '#source/client/page/dom';
import { isFanView } from '#source/client/views/shown-view';

export function changeFilter(change: () => void): void {
  releaseView();
  if (isFanView()) {
    applyChange(change);
    pageAction('highlightFanFamilies')();
    pageAction('updateHighlight')();
    updateAddress();
  } else {
    pageAction('redrawWithMotion')(() => {
      applyChange(change);
    });
  }
  updateFiltersBadge();
}

export function resetFilters(): void {
  changeFilter(() => {
    pageAction('clearFanFamily')();
    elementOf('search', HTMLInputElement).value = '';
    viewState.branches = allBranchIds();
    viewState.legendFilter = null;
    viewState.query = '';
    viewState.reach = Reach.DIRECT;
  });
  syncLegendButtons();
}

function applyChange(change: () => void): void {
  change();
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
  pageAction('syncControls')();
}
