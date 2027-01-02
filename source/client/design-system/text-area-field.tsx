import type { ReactNode } from 'react';

export function TextAreaField(props: TextAreaFieldProps): ReactNode {
  return (
    <label className="field-label">
      {props.label}
      <textarea
        className="ui-textarea"
        maxLength={props.maximumLength}
        name={props.name}
        placeholder={props.example}
      />
    </label>
  );
}

type TextAreaFieldProps = {
  example?: string | undefined;
  label: string;
  maximumLength: number;
  name: string;
};
