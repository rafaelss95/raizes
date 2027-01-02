import type { ReactNode } from 'react';
import '#source/client/design-system/inline-form.css';

export function FormActions(props: FormActionsProps): ReactNode {
  return <div className="button-row suggestion-actions">{props.children}</div>;
}

export function NameChanger(props: NameChangerProps): ReactNode {
  return (
    <button className="change-name" onClick={props.onPress} type="button">
      {props.children}
    </button>
  );
}

type FormActionsProps = { children: ReactNode };

type NameChangerProps = { children: ReactNode; onPress: () => void };
