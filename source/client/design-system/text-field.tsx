import type { ReactNode } from 'react';
import { FormSize } from '#source/client/design-system/form-size';
import '#source/client/design-system/text-field.css';

export enum InputKind {
  NUMBER = 'numeric',
  TEXT = 'text',
}

export function DateRow(props: DateRowProps): ReactNode {
  return <div className="date-row">{props.children}</div>;
}

export function TextField(props: TextFieldProps): ReactNode {
  return (
    <label className="field-label">
      {props.label}
      <input
        autoComplete="off"
        className="ui-input"
        data-size={props.size ?? FormSize.USUAL}
        defaultValue={props.start}
        inputMode={props.kind ?? InputKind.TEXT}
        maxLength={props.maximumLength}
        name={props.name}
        placeholder={props.example}
        type="text"
      />
    </label>
  );
}

type DateRowProps = { children: ReactNode };

type TextFieldProps = {
  example?: string | undefined;
  kind?: InputKind | undefined;
  label: string;
  maximumLength: number;
  name: string;
  size?: FormSize | undefined;
  start?: string | undefined;
};
