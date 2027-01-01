import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { MapEra, Reach, viewState } from '#source/client/app/view-state';
import { usualLevels } from '#source/client/controls/confirmation-filter';
import { releaseView } from '#source/client/controls/drawer-space';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { syncLegendButtons } from '#source/client/controls/legend-filters';
import { allBranchIds } from '#source/client/family/branches';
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
    viewState.branches = allBranchIds();
    viewState.confirmations = usualLevels;
    viewState.legendFilter = null;
    viewState.mapEra = MapEra.ALL;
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
