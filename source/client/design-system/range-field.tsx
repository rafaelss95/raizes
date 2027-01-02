import type { ReactNode } from 'react';
import '#source/client/design-system/range-field.css';

export function RangeField(props: RangeFieldProps): ReactNode {
  return (
    <label className="field-label range-field">
      <span>{props.label}</span>
      <input
        className="range-bar"
        data-part="range"
        max={props.largest}
        min={props.smallest}
        onChange={({ target }) => props.onChange(target.valueAsNumber)}
        step={props.step}
        type="range"
        value={props.value}
      />
    </label>
  );
}

type RangeFieldProps = RangeLimits & RangeValue;

type RangeLimits = { largest: number; smallest: number; step: number };

type RangeValue = { label: string; onChange: (value: number) => void; value: number };
