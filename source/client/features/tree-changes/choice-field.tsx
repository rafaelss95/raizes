import type { ReactNode } from 'react';
import { useState } from 'react';
import type { SelectOption, SelectSearch } from '#source/client/design-system/select-types';
import { SelectField } from '#source/client/design-system/select-field';

export function ChoiceField(props: ChoiceFieldProps): ReactNode {
  const [value, setValue] = useState(props.start);
  return (
    <SelectField
      label={props.label}
      name={props.name}
      onChange={(chosen) => {
        setValue(chosen);
        props.onChoose?.(chosen);
      }}
      options={props.options}
      search={props.search}
      value={value}
    />
  );
}

type ChoiceFieldProps = {
  label: string;
  name: string;
  onChoose?: ((value: string) => void) | undefined;
  options: ReadonlyArray<SelectOption>;
  search?: SelectSearch | undefined;
  start: string;
};
