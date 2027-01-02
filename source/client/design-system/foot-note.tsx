import type { ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';
import type { StatusTone } from '#source/client/design-system/form';
import { FormStatus } from '#source/client/design-system/form';
import '#source/client/design-system/foot-note.css';

export function FootNote(props: FootNoteProps): ReactNode {
  const id = useId();
  const statusId = useId();
  const { hasFocus } = props;
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (hasFocus) {
      field.current?.focus({ preventScroll: true });
    }
  }, [hasFocus]);
  return (
    <form
      className="foot-note"
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit(event.currentTarget);
      }}
    >
      {props.lead}
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <textarea
        aria-describedby={statusId}
        className="ui-textarea"
        id={id}
        maxLength={props.maximumLength}
        name={props.name}
        placeholder={props.example}
        ref={field}
      />
      <FormStatus id={statusId} text={props.status} tone={props.tone} />
      {props.children}
    </form>
  );
}

type FootNoteProps = NoteField & NoteStatus;

type NoteField = {
  example: string;
  hasFocus: boolean;
  label: string;
  maximumLength: number;
  name: string;
};

type NoteStatus = {
  children: ReactNode;
  lead?: ReactNode;
  onSubmit: (form: HTMLFormElement) => void;
  status: string;
  tone: StatusTone;
};
