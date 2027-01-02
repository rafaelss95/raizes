import type { ReactNode } from 'react';
import '#source/client/design-system/topic-chips.css';

export function TopicChips(props: TopicChipsProps): ReactNode {
  return (
    <div className="topic-place">
      <fieldset aria-label={props.label} className="topic-chips">
        {props.topics.map(({ label, value }) => (
          <button
            aria-pressed={value === props.chosen}
            className="topic-chip"
            key={value}
            onClick={() => props.onChoose(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}

type Topic = { label: string; value: string };

type TopicChipsProps = {
  chosen: string;
  label: string;
  onChoose: (value: string) => void;
  topics: ReadonlyArray<Topic>;
};
