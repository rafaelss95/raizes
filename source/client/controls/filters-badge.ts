import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import {
  hasConfirmationFilter,
  isOpeningConfirmation,
} from '#source/client/controls/confirmation-filter';
import { activeFilterCount } from '#source/client/controls/filter-count';
import { changeFilters } from '#source/client/controls/filters-state';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { activeFiltersText } from '#source/client/texts/controls-texts';
import { isFamilyView } from '#source/client/views/shown-view';

export function updateFiltersBadge(): void {
  const filterCount = activeFilterCount({
    branchCount: family().branches.length,
    chosenBranchCount: viewState.branches.length,
    hasConfirmation: hasConfirmationFilter(),
    isFanFamilyChosen: pageAction('isFanFamilyChosen')(),
    reach: viewState.reach,
    traitCount: Object.values(viewState.traits).filter((choices) => choices != null).length,
    view: viewState.view,
  });
  const isAsOpened = isFamilyView()
    ? filterCount === 0
    : filterCount === 1 && isOpeningConfirmation();
  const badge = elementOf('filters-badge', HTMLElement);
  badge.hidden = filterCount === 0;
  badge.textContent = String(filterCount);
  changeFilters({ isAsOpened });
  elementOf('filters-button', HTMLElement).setAttribute(
    'aria-label',
    activeFiltersText(filterCount),
  );
}
