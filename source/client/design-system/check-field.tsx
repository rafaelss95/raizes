import type { ReactNode } from 'react';
import '#source/client/design-system/check-field.css';

export function CheckField(props: CheckFieldProps): ReactNode {
  return (
    <label className="check-field field-label">
      <input
        className="check-field-input"
        defaultChecked={props.isChecked}
        name={props.name}
        type="checkbox"
      />
      <span>{props.label}</span>
    </label>
  );
}

type CheckFieldProps = { isChecked?: boolean | undefined; label: string; name: string };
