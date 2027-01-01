import { viewState } from '#source/client/app/view-state';
import { changeFilter } from '#source/client/controls/filter-changes';
import { choicesIn } from '#source/client/controls/filter-choices';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { traitField } from '#source/client/controls/trait-fields';
import { allBranchIds } from '#source/client/family/branches';
import { family } from '#source/client/family/family-store';
import { TraitKind } from '#source/client/family/person-traits';
import { mapCopy } from '#source/client/texts/map-texts';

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
    traitField(TraitKind.ERAS, 'map-eras'),
  ]);
}
