import type { ReactNode } from 'react';
import '#source/client/design-system/text-area-field.css';

export enum TextAreaHeight {
  LONG = 'long',
  TALL = 'tall',
  USUAL = 'usual',
}

export function TextAreaField(props: TextAreaFieldProps): ReactNode {
  return (
    <label className="field-label">
      {props.label}
      <textarea
        aria-describedby={props.hintId}
        className="ui-textarea"
        data-height={props.height ?? TextAreaHeight.USUAL}
        defaultValue={props.start}
        id={props.id}
        maxLength={props.maximumLength}
        name={props.name}
        onChange={({ currentTarget }) => props.onWrite?.(currentTarget.value)}
        placeholder={props.example}
      />
    </label>
  );
}

type TextAreaFieldProps = {
  example?: string | undefined;
  height?: TextAreaHeight | undefined;
  hintId?: string | undefined;
  id?: string | undefined;
  label: string;
  maximumLength: number;
  name: string;
  onWrite?: ((text: string) => void) | undefined;
  start?: string | undefined;
};
