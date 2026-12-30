import { MapEra, Reach, ViewId } from '#source/client/app/view-state';

export function activeFilterCount(filters: ActiveFilters): number {
  const isReachUsed = filters.view === ViewId.CANOPY || filters.view === ViewId.LINES;
  const isBranchUsed = filters.view !== ViewId.FAMILY;
  const activeFilters = [
    isReachUsed && filters.reach !== Reach.DIRECT,
    isBranchUsed && filters.chosenBranchCount !== filters.branchCount,
    filters.hasLegendFilter,
    filters.isFanFamilyChosen,
    filters.view === ViewId.MAP && filters.mapEra !== MapEra.ALL,
  ];
  return activeFilters.filter(Boolean).length;
}

export type ActiveFilters = {
  branchCount: number;
  chosenBranchCount: number;
  hasLegendFilter: boolean;
  isFanFamilyChosen: boolean;
  mapEra: MapEra;
  reach: Reach;
  view: ViewId;
};
