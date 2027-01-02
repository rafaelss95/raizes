import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { ListedOption } from '#source/client/controls/multiselect-markup';

type FieldActions = {
  choose: (choices: FilterChoices) => void;
  chosen: () => FilterChoices;
  name: string;
};

export type FieldLook = { hasSearch: boolean; label: string; options: ReadonlyArray<ListedOption> };

export type FilterField = FieldActions & FieldLook;
