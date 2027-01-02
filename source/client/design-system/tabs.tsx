import type { ReactNode } from 'react';
import { groupedNumber } from '@rafaelss95/toolkit/counted-text';
import { ChoiceButtons } from '#source/client/design-system/choice-buttons';
import '#source/client/design-system/tabs.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function Tabs<T extends string>(props: TabsProps<T>): ReactNode {
  return (
    <ChoiceButtons
      choiceClass="suggestion-tab"
      choices={props.tabs.map((tab) => ({ content: <TabContent tab={tab} />, value: tab.value }))}
      chosen={props.chosen}
      groupClass="suggestion-tabs tab-group"
      label={props.label}
      onChoose={props.onChoose}
    />
  );
}

function TabContent({ tab: { count = 0, detail, label } }: TabContentProps): ReactNode {
  return (
    <>
      {detail == null ? label : <DetailedLabel detail={detail} label={label} />}
      {count === 0 ? null : (
        <>
          {' '}
          <span className="tab-count">{groupedNumber(count)}</span>
        </>
      )}
    </>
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

type Tab<T extends string> = TabValue<T> & TabWords;

type TabContentProps = { tab: TabWords };

type TabValue<T extends string> = { value: T };

type TabWords = { count?: number | undefined; detail?: string | undefined; label: string };

type TabsProps<T extends string> = {
  chosen: T;
  label: string;
  onChoose: (value: T) => void;
  tabs: ReadonlyArray<Tab<T>>;
};
