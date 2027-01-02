import type { SelectOption, SelectSearch } from '#source/client/design-system/select-types';
import { matchingOptions } from '#source/client/controls/matching-options';
import { findPerson } from '#source/client/family/family-store';
import { isPersonMatch, roleInList } from '#source/client/family/people-list';
import { controlsCopy } from '#source/client/texts/controls-texts';

export const personSearch: SelectSearch = {
  emptyText: controlsCopy.nobodyFound,
  isFound: (option, searchText) =>
    findPerson(option.value) == null
      ? matchingOptions([option], searchText.trim()).length > 0
      : isPersonMatch(option.value, searchText),
  label: controlsCopy.personSearchInList,
  placeholder: controlsCopy.personSearch,
};

export function personOptions(options: ReadonlyArray<SelectOption>): ReadonlyArray<SelectOption> {
  return options.map(({ text, value }) => ({
    get detail(): string | null {
      const role = findPerson(value) == null ? '' : roleInList(value);
      return role.length === 0 ? null : role;
    },
    text,
    value,
  }));
}
