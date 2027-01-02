import type { FilterChoices } from '#source/client/controls/filter-choices';

type FieldActions = {
  choose: (choices: FilterChoices) => void;
  chosen: () => FilterChoices;
  name: string;
};

export type FieldLook = { hasSearch: boolean; label: string; options: ReadonlyArray<ListedOption> };

export type FilterField = FieldActions & FieldLook;

export type ListedOption = {
  count?: number;
  otherNames?: ReadonlyArray<string>;
  text: string;
  value: string;
};
