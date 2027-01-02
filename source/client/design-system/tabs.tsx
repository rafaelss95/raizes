import type { ReactNode } from 'react';
import { groupedNumber } from '@rafaelss95/toolkit/counted-text';
import '#source/client/design-system/tabs.css';

export function Tabs<T extends string>(props: TabsProps<T>): ReactNode {
  return (
    <fieldset aria-label={props.label} className="suggestion-tabs tab-group">
      {props.tabs.map(({ count = 0, label, value }) => (
        <button
          aria-pressed={value === props.chosen}
          className="suggestion-tab"
          key={value}
          onClick={() => props.onChoose(value)}
          type="button"
        >
          {label}
          {count === 0 ? null : (
            <>
              {' '}
              <span className="tab-count">{groupedNumber(count)}</span>
            </>
          )}
        </button>
      ))}
    </fieldset>
  );
}

type Tab<T extends string> = { count?: number | undefined; label: string; value: T };

type TabsProps<T extends string> = {
  chosen: T;
  label: string;
  onChoose: (value: T) => void;
  tabs: ReadonlyArray<Tab<T>>;
};
