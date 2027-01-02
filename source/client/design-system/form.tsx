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
const messageClasses = {
  [StatusTone.ERROR]: 'error suggestion-message',
  [StatusTone.QUIET]: 'suggestion-message',
} satisfies Record<StatusTone, string>;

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

export function FormMessage(props: FormMessageProps): ReactNode {
  return (
    <output aria-live="polite" className={messageClasses[props.tone]}>
      {props.text}
    </output>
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

type FormMessageProps = { text: string; tone: StatusTone };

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
