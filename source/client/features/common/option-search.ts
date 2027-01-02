import { matchingOptions } from '#source/client/controls/matching-options';
import { controlsCopy } from '#source/client/texts/controls-texts';

export const optionSearch = {
  emptyText: controlsCopy.nothingFound,
  isFound: (option: SearchedOption, searchText: string): boolean =>
    matchingOptions([option], searchText).length > 0,
  label: controlsCopy.optionSearch,
  placeholder: controlsCopy.optionSearch,
};

type SearchedOption = { otherNames?: ReadonlyArray<string>; text: string };
