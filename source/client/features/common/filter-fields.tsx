import type { ReactNode } from 'react';
import type { FilterField } from '#source/client/controls/filter-panel';
import { FilterGroup, FilterGroupLook } from '#source/client/design-system/filter-group';
import { MultipleChoice } from '#source/client/features/common/multiple-choice';
import { optionSearch } from '#source/client/features/common/option-search';
import { activeFiltersText, controlsCopy } from '#source/client/texts/controls-texts';

const OPEN_FIELD_COUNT = 2;
const collator = new Intl.Collator('pt-BR');

export function FilterFields(props: FilterFieldsProps): ReactNode {
  const fields = props.fields
    .filter(({ options }) => options.length > 1)
    .toSorted((one, other) => collator.compare(one.label, other.label));
  const activeCount = fields.filter((field) => field.chosen() != null).length;
  return (
    <FilterGroup.Root
      activeCount={activeCount}
      fieldCount={fields.length}
      look={props.look ?? FilterGroupLook.PANEL}
      openFieldCount={props.openFieldCount ?? OPEN_FIELD_COUNT}
      toggleName={activeFiltersText(activeCount)}
      toggleText={controlsCopy.filters}
    >
      {fields.map(({ choose, chosen, hasSearch, label, name, options }) => (
        <FilterGroup.Field key={name} label={label}>
          {({ id, labelId }) => (
            <MultipleChoice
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
