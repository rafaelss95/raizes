import type { ReactNode, RefCallback } from 'react';
import '#source/client/design-system/form.css';

export enum StatusTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

const statusClasses = {
  [StatusTone.ERROR]: 'hint error',
  [StatusTone.QUIET]: 'hint',
} satisfies Record<StatusTone, string>;

export function Form(props: FormProps): ReactNode {
  return (
    <form
      className="form-fields"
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
    <p aria-live="polite" className={statusClasses[props.tone]} data-part="status">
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
  id: string;
  onSubmit: (form: HTMLFormElement) => void;
  reference: RefCallback<HTMLFormElement>;
};

type FormStatusProps = { text: string; tone: StatusTone };

type HintProps = { children: ReactNode; id?: string | undefined };
