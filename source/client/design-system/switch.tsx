import type { ReactNode } from 'react';

export function Switch(props: SwitchProps): ReactNode {
  return (
    <label className="switch-choice">
      <input
        aria-checked={props.isOn}
        checked={props.isOn}
        className="switch"
        disabled={props.isDisabled}
        onChange={({ currentTarget }) => props.onChange(currentTarget.checked)}
        role="switch"
        type="checkbox"
      />
      <span className="switch-text">
        <b className="switch-title">{props.label}</b>
        {props.hint == null ? null : <small className="switch-hint">{props.hint}</small>}
      </span>
    </label>
  );
}

type SwitchProps = {
  hint?: string | undefined;
  isDisabled?: boolean | undefined;
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean) => void;
};
