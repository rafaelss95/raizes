import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum SwitchPlace {
  FOOT = 'foot',
}

export function Switch(props: SwitchProps): ReactNode {
  return (
    <label className="switch-choice" data-place={props.place}>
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
        <Words className="switch-title" tag={WordsTag.NAME}>
          {props.label}
        </Words>
        {props.hint == null ? null : (
          <Words className="switch-hint" tag={WordsTag.NOTE}>
            {props.hint}
          </Words>
        )}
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
  place?: SwitchPlace | undefined;
};
