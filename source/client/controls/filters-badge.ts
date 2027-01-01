import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { hasConfirmationFilter } from '#source/client/controls/confirmation-filter';
import { activeFilterCount } from '#source/client/controls/filter-count';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { activeFiltersText } from '#source/client/texts/controls-texts';

export function updateFiltersBadge(): void {
  const filterCount = activeFilterCount({
    branchCount: family().branches.length,
    chosenBranchCount: viewState.branches.length,
    hasConfirmation: hasConfirmationFilter(),
    hasEraFilter: viewState.mapEras != null,
    hasLegendFilter: viewState.legendFilter != null,
    isFanFamilyChosen: pageAction('isFanFamilyChosen')(),
    reach: viewState.reach,
    view: viewState.view,
  });
  const badge = elementOf('filters-badge', HTMLElement);
  badge.hidden = filterCount === 0;
  badge.textContent = String(filterCount);
  elementOf('filters-reset', HTMLElement).classList.toggle('unused', filterCount === 0);
  elementOf('filters-button', HTMLElement).setAttribute(
    'aria-label',
    activeFiltersText(filterCount),
  );
}
