import type { ReactNode } from 'react';
import { useId } from 'react';
import '#source/client/design-system/field.css';

export function Field(props: FieldProps): ReactNode {
  const id = useId();
  const labelId = `${id}-label`;
  return (
    <div className="field">
      <span className="field-name" id={labelId}>
        {props.label}
      </span>
      <div className="field-select">{props.children({ id: `${id}-button`, labelId })}</div>
    </div>
  );
}

type FieldNames = { id: string; labelId: string };

type FieldProps = { children: (names: FieldNames) => ReactNode; label: string };
