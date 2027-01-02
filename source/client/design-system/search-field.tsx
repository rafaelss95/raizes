import type { ReactNode } from 'react';

export function SearchField(props: SearchFieldProps): ReactNode {
  return (
    <input
      aria-label={props.label}
      autoComplete="off"
      className="start-search"
      data-part="search"
      onChange={({ target }) => props.onChange(target.value)}
      placeholder={props.label}
      type="search"
      value={props.value}
    />
  );
}

type SearchFieldProps = { label: string; onChange: (value: string) => void; value: string };
