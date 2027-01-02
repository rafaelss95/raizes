import type { ReactNode } from 'react';
import '#source/client/design-system/search-field.css';

export enum SearchLook {
  ROOMY = 'roomy',
  USUAL = 'usual',
}

export function SearchField(props: SearchFieldProps): ReactNode {
  return (
    <input
      aria-label={props.label}
      autoComplete="off"
      className="start-search"
      data-look={props.look ?? SearchLook.USUAL}
      data-part="search"
      onChange={({ target }) => props.onChange(target.value)}
      placeholder={props.label}
      type="search"
      value={props.value}
    />
  );
}

type SearchFieldProps = {
  label: string;
  look?: SearchLook;
  onChange: (value: string) => void;
  value: string;
};
