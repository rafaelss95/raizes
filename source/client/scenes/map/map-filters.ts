import { MapEra, viewState } from '#source/client/app/view-state';
import { changeFilter } from '#source/client/controls/filter-changes';
import { choicesIn } from '#source/client/controls/filter-choices';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { allBranchIds } from '#source/client/family/branches';
import { family } from '#source/client/family/family-store';
import { eraYears } from '#source/client/scenes/map/map-people';
import { mapCopy } from '#source/client/texts/map-texts';

const eraOrder = [
  MapEra.OLDEST,
  MapEra.NINETEENTH_CENTURY,
  MapEra.EARLY_CENTURY,
  MapEra.RECENT,
] as const;

export function mapFilterPanel(): FilterPanel {
  return new FilterPanel('map-filters', () => [
    {
      choose: (choices): void => {
        changeFilter(() => {
          viewState.branches = choices ?? allBranchIds();
        });
      },
      chosen: () => choicesIn(viewState.branches, allBranchIds()),
      hasSearch: false,
      label: mapCopy.branches,
      name: 'map-branches',
      options: family().branches.map(({ id, name }) => ({ text: name, value: id })),
    },
    {
      choose: (choices): void => {
        changeFilter(() => {
          viewState.mapEras = choices == null ? null : choicesIn(choices, eraOrder);
        });
      },
      chosen: () => viewState.mapEras,
      hasSearch: false,
      label: mapCopy.eras,
      name: 'map-eras',
      options: eraOrder.map((era) => ({ text: mapCopy.era(eraYears[era]), value: era })),
    },
  ]);
}
