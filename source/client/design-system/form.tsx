import type { ReactNode, RefCallback } from 'react';
import { FormSize } from '#source/client/design-system/form-size';
import '#source/client/design-system/form.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum StatusTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

const statusClasses = {
  [FormSize.LARGE]: { [StatusTone.ERROR]: 'error form-status', [StatusTone.QUIET]: 'form-status' },
  [FormSize.PLAIN]: { [StatusTone.ERROR]: 'hint error', [StatusTone.QUIET]: 'hint' },
  [FormSize.SMALL]: { [StatusTone.ERROR]: 'hint error', [StatusTone.QUIET]: 'hint' },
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

export function HiddenField(props: HiddenFieldProps): ReactNode {
  return <input name={props.name} type="hidden" value={props.value} />;
}

export function Hint(props: HintProps): ReactNode {
  return (
    <Words className="hint" id={props.id} tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

export function OptionalFields(props: OptionalFieldsProps): ReactNode {
  return <div hidden={!props.isShown}>{props.children}</div>;
}

export function RowForm(props: RowFormProps): ReactNode {
  return (
    <form
      className="button-row"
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

type HiddenFieldProps = { name: string; value: string };

type HintProps = { children: ReactNode; id?: string | undefined };

type OptionalFieldsProps = { children: ReactNode; isShown: boolean };

type RowFormProps = {
  children: ReactNode;
  onSubmit: (form: HTMLFormElement) => void;
  reference: RefCallback<HTMLFormElement>;
};
