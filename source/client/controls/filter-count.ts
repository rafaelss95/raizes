import { Reach, ViewId } from '#source/client/app/view-state';

export function activeFilterCount(filters: ActiveFilters): number {
  const isReachUsed = filters.view === ViewId.CANOPY || filters.view === ViewId.LINES;
  const hasSeveralPeople = filters.view !== ViewId.FAMILY;
  const activeFilters = [
    isReachUsed && filters.reach !== Reach.DIRECT,
    hasSeveralPeople && filters.chosenBranchCount !== filters.branchCount,
    hasSeveralPeople && filters.hasConfirmation,
    filters.hasLegendFilter,
    filters.isFanFamilyChosen,
    filters.view === ViewId.MAP && filters.hasEraFilter,
  ];
  return activeFilters.filter(Boolean).length;
}

export type ActiveFilters = {
  branchCount: number;
  chosenBranchCount: number;
  hasConfirmation: boolean;
  hasEraFilter: boolean;
  hasLegendFilter: boolean;
  isFanFamilyChosen: boolean;
  reach: Reach;
  view: ViewId;
};
