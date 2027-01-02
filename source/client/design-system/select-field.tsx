import type { ReactNode } from 'react';
import { useId } from 'react';
import type { SelectOption, SelectSearch } from '#source/client/design-system/select-types';
import { Select } from '#source/client/design-system/select';

export function SelectField(props: SelectFieldProps): ReactNode {
  const id = useId();
  const labelId = `${id}-label`;
  return (
    <div className="suggestion-field">
      <span id={labelId}>{props.label}</span>
      <Select
        id={id}
        labelId={labelId}
        onChange={props.onChange}
        options={props.options}
        search={props.search}
        value={props.value}
      />
      <input name={props.name} type="hidden" value={props.value} />
    </div>
  );
}

type FieldChoice = {
  onChange: (value: string) => void;
  options: ReadonlyArray<SelectOption>;
  search?: SelectSearch | undefined;
  value: string;
};

type FieldNames = { label: string; name: string };

type SelectFieldProps = FieldChoice & FieldNames;
