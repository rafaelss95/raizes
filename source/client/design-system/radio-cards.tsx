import type { ReactNode } from 'react';
import { useId } from 'react';
import '#source/client/design-system/file-desk.css';

export function RadioCards<T extends string>(props: RadioCardsProps<T>): ReactNode {
  const name = useId();
  return (
    <div aria-labelledby={props.labelId} className="radio-cards" role="radiogroup">
      {props.options.map(({ detail, text, value }) => (
        <label className="radio-card" key={value}>
          <input
            checked={value === props.chosen}
            className="radio-card-input"
            name={name}
            onChange={() => props.onChoose(value)}
            type="radio"
            value={value}
          />
          <span className="radio-card-text">
            {text}
            <span className="radio-card-detail">{detail}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

type RadioCard<T> = { detail: string; text: string; value: T };

type RadioCardsProps<T> = {
  chosen: T;
  labelId: string;
  onChoose: (value: T) => void;
  options: ReadonlyArray<RadioCard<T>>;
};
