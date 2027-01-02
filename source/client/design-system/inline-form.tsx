import type { ReactNode } from 'react';
import '#source/client/design-system/inline-form.css';
import { Pressable } from '#source/client/design-system/button';

export function FieldPair(props: FieldPairProps): ReactNode {
  return <div className="sender-fields">{props.children}</div>;
}

export function FormActions(props: FormActionsProps): ReactNode {
  return <div className="button-row suggestion-actions">{props.children}</div>;
}

export function FormLines(props: FormLinesProps): ReactNode {
  return <div>{props.children}</div>;
}

export function InlineForm(props: InlineFormProps): ReactNode {
  return (
    <form
      aria-label={props.label}
      className="date-form"
      id={props.id}
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit(event.currentTarget);
      }}
    >
      {props.children}
    </form>
  );
}

export function NameChanger(props: NameChangerProps): ReactNode {
  return (
    <Pressable className="change-name" onPress={props.onPress}>
      {props.children}
    </Pressable>
  );
}

type FieldPairProps = { children: ReactNode };

type FormActionsProps = { children: ReactNode };

type FormLinesProps = { children: ReactNode };

type InlineFormProps = {
  children: ReactNode;
  id: string;
  label: string;
  onSubmit: (form: HTMLFormElement) => void;
};

type NameChangerProps = { children: ReactNode; onPress: () => void };
