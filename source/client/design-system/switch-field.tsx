import type { ReactNode } from 'react';
import { useId } from 'react';
import '#source/client/design-system/switch-field.css';

export function SwitchField(props: SwitchFieldProps): ReactNode {
  const fieldId = useId();
  const hintId = useId();
  return (
    <label className="field-label switch-choice switch-field" htmlFor={fieldId}>
      <input
        aria-checked={props.isOn}
        aria-describedby={hintId}
        checked={props.isOn}
        className="switch"
        disabled={props.isDisabled}
        id={fieldId}
        onChange={({ target }) => props.onChange(target.checked)}
        role="switch"
        type="checkbox"
      />
      <SwitchTexts hint={props.hint} hintId={hintId} label={props.label} />
    </label>
  );
}

function SwitchTexts({ hint, hintId, label }: SwitchTextsProps): ReactNode {
  return (
    <span className="switch-text">
      <b className="switch-title">{label}</b>
      <small className="switch-hint" id={hintId}>
        {hint}
      </small>
    </span>
  );
}

type SwitchFieldProps = {
  hint: string;
  isDisabled?: boolean | undefined;
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean) => void;
};

type SwitchTextsProps = { hint: string; hintId: string; label: string };
