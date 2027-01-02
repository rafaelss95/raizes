import type { ReactNode } from 'react';
import type { FilterField } from '#source/client/controls/filter-panel';
import { matchingOptions } from '#source/client/controls/matching-options';
import { FilterGroup, FilterGroupLook } from '#source/client/design-system/filter-group';
import { MultipleSelect } from '#source/client/design-system/select';
import { controlsCopy } from '#source/client/texts/controls-texts';

const OPEN_FIELD_COUNT = 2;
const collator = new Intl.Collator('pt-BR');
const optionSearch = {
  emptyText: controlsCopy.nothingFound,
  isFound: (option: SearchedOption, searchText: string): boolean =>
    matchingOptions([option], searchText).length > 0,
  label: controlsCopy.optionSearch,
  placeholder: controlsCopy.optionSearch,
};

export function FilterFields(props: FilterFieldsProps): ReactNode {
  const fields = props.fields
    .filter(({ options }) => options.length > 1)
    .toSorted((one, other) => collator.compare(one.label, other.label));
  return (
    <FilterGroup.Root
      activeCount={fields.filter((field) => field.chosen() != null).length}
      fieldCount={fields.length}
      look={props.look ?? FilterGroupLook.PANEL}
      openFieldCount={props.openFieldCount ?? OPEN_FIELD_COUNT}
    >
      {fields.map(({ choose, chosen, hasSearch, label, name, options }) => (
        <FilterGroup.Field key={name} label={label}>
          {({ id, labelId }) => (
            <MultipleSelect
              id={id}
              labelId={labelId}
              onChange={choose}
              options={options}
              search={hasSearch ? optionSearch : null}
              values={chosen()}
            />
          )}
        </FilterGroup.Field>
      ))}
    </FilterGroup.Root>
  );
}

type FilterFieldsProps = {
  fields: ReadonlyArray<FilterField>;
  look?: FilterGroupLook;
  openFieldCount?: number;
};

type SearchedOption = { otherNames?: ReadonlyArray<string>; text: string };
