import type { ReactNode } from 'react';
import { useId } from 'react';
import { FormSize } from '#source/client/design-system/form-size';
import '#source/client/design-system/text-field.css';

export enum InputKind {
  NUMBER = 'numeric',
  TEXT = 'text',
}

enum FieldState {
  LOCKED = 'locked',
  OPEN = 'open',
}

const fieldClasses = {
  [FieldState.LOCKED]: 'field-label other-sender stored',
  [FieldState.OPEN]: 'field-label other-sender',
} satisfies Record<FieldState, string>;

export function DateRow(props: DateRowProps): ReactNode {
  return <div className="date-row">{props.children}</div>;
}

export function TextField(props: TextFieldProps): ReactNode {
  const lockId = useId();
  return (
    <>
      <label
        className={fieldClasses[props.lock == null ? FieldState.OPEN : FieldState.LOCKED]}
        data-label={props.lock}
        hidden={props.isHidden}
      >
        {props.label}
        <input
          aria-describedby={props.lock == null ? undefined : lockId}
          autoComplete={props.completion ?? 'off'}
          className="ui-input"
          data-size={props.size ?? FormSize.USUAL}
          defaultValue={props.start}
          disabled={props.lock != null}
          id={props.id}
          inputMode={props.kind ?? InputKind.TEXT}
          maxLength={props.maximumLength}
          name={props.name}
          placeholder={props.example}
          type="text"
        />
      </label>
      {props.lock == null ? null : (
        <>
          <span hidden id={lockId}>
            {props.lock}
          </span>
          <input name={props.name} type="hidden" value={props.start} />
        </>
      )}
    </>
  );
}

type DateRowProps = { children: ReactNode };

type TextFieldLook = {
  example?: string | undefined;
  kind?: InputKind | undefined;
  label: string;
  maximumLength: number;
  name: string;
  size?: FormSize | undefined;
  start?: string | undefined;
};

type TextFieldProps = TextFieldLook & TextFieldStart;

type TextFieldStart = {
  completion?: string | undefined;
  id?: string | undefined;
  isHidden?: boolean | undefined;
  lock?: string | undefined;
  start?: string | undefined;
};
