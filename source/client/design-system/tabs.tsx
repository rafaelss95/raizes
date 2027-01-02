import type { ReactNode } from 'react';
import { groupedNumber } from '@rafaelss95/toolkit/counted-text';
import '#source/client/design-system/tabs.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function Tabs<T extends string>(props: TabsProps<T>): ReactNode {
  return (
    <fieldset aria-label={props.label} className="suggestion-tabs tab-group">
      {props.tabs.map(({ count = 0, detail, label, value }) => (
        <button
          aria-pressed={value === props.chosen}
          className="suggestion-tab"
          key={value}
          onClick={() => props.onChoose(value)}
          type="button"
        >
          {detail == null ? label : <DetailedLabel detail={detail} label={label} />}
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

function DetailedLabel({ detail, label }: DetailedLabelProps): ReactNode {
  return (
    <span className="detailed-tab">
      <Words tag={WordsTag.NAME}>{label}</Words>
      <Words className="tab-detail" tag={WordsTag.NOTE}>
        {detail}
      </Words>
    </span>
  );
}

type DetailedLabelProps = { detail: string; label: string };

type Tab<T extends string> = {
  count?: number | undefined;
  detail?: string | undefined;
  label: string;
  value: T;
};

type TabsProps<T extends string> = {
  chosen: T;
  label: string;
  onChoose: (value: T) => void;
  tabs: ReadonlyArray<Tab<T>>;
};
