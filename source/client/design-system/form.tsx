import type { ReactNode, RefCallback } from 'react';
import { FormSize } from '#source/client/design-system/form-size';
import '#source/client/design-system/form.css';

export enum StatusTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

const statusClasses = {
  [FormSize.LARGE]: { [StatusTone.ERROR]: 'form-status', [StatusTone.QUIET]: 'form-status' },
  [FormSize.USUAL]: { [StatusTone.ERROR]: 'hint error', [StatusTone.QUIET]: 'hint' },
} satisfies Record<FormSize, Record<StatusTone, string>>;

export function Form(props: FormProps): ReactNode {
  return (
    <form
      className="form-fields"
      data-size={props.size ?? FormSize.USUAL}
      id={props.id}
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit(event.currentTarget);
      }}
      ref={props.reference}
    >
      {props.children}
    </form>
  );
}

export function FormStatus(props: FormStatusProps): ReactNode {
  return (
    <p
      aria-live="polite"
      className={statusClasses[props.size ?? FormSize.USUAL][props.tone]}
      data-part="status"
      id={props.id}
    >
      {props.text}
    </p>
  );
}

export function Hint(props: HintProps): ReactNode {
  return (
    <p className="hint" id={props.id}>
      {props.children}
    </p>
  );
}

type FormProps = {
  children: ReactNode;
  id?: string | undefined;
  onSubmit: (form: HTMLFormElement) => void;
  reference?: RefCallback<HTMLFormElement> | undefined;
  size?: FormSize | undefined;
};

type FormStatusProps = {
  id?: string | undefined;
  size?: FormSize | undefined;
  text: string;
  tone: StatusTone;
};

type HintProps = { children: ReactNode; id?: string | undefined };
