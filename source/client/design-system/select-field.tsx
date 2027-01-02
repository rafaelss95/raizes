import type { ReactNode } from 'react';
import { useId } from 'react';
import type { SelectOption, SelectSearch } from '#source/client/design-system/select-types';
import { Select } from '#source/client/design-system/select';

export function SelectField(props: SelectFieldProps): ReactNode {
  const ownId = useId();
  const id = props.id ?? ownId;
  const labelId = `${id}-label`;
  return (
    <div
      className={props.lock == null ? 'suggestion-field' : 'stored suggestion-field'}
      data-label={props.lock}
    >
      <span id={labelId}>{props.label}</span>
      <Select
        description={props.lock}
        id={id}
        isDisabled={props.lock != null}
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

type FieldNames = {
  id?: string | undefined;
  label: string;
  lock?: string | undefined;
  name: string;
};

type SelectFieldProps = FieldChoice & FieldNames;
