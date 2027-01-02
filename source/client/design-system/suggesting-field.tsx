import type { ReactNode } from 'react';
import { useId, useState } from 'react';

export function SuggestingField(props: SuggestingFieldProps): ReactNode {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<ReadonlyArray<string>>([]);
  return (
    <label className="field-label">
      {props.label}
      <input
        autoComplete="off"
        className="ui-input"
        defaultValue={props.start}
        list={listId}
        maxLength={props.maximumLength}
        name={props.name}
        onChange={({ currentTarget }) => setSuggestions(props.suggestionsFor(currentTarget.value))}
        placeholder={props.example}
        type="text"
      />
      <datalist id={listId}>
        {suggestions.map((suggestion) => (
          <option key={suggestion}>{suggestion}</option>
        ))}
      </datalist>
    </label>
  );
}

type SuggestingFieldProps = {
  example: string;
  label: string;
  maximumLength: number;
  name: string;
  start: string;
  suggestionsFor: (text: string) => ReadonlyArray<string>;
};
