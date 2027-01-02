import type { ReactNode } from 'react';
import { useRef } from 'react';
import { CompareButton, CompareShape } from '#source/client/design-system/compare-button';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

export function CompareTopics({ topics }: CompareTopicsProps): ReactNode {
  return (
    <div className="compare-topics" data-part="compare-topics" data-scroll-area="">
      {topics.map(({ isChosen, key, onPress, text }) => (
        <button
          aria-pressed={isChosen}
          className="compare-topic"
          key={key}
          onClick={onPress}
          type="button"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function CompareViews<T extends string>(props: CompareViewsProps<T>): ReactNode {
  return (
    <fieldset aria-label={props.label} className="compare-views">
      {props.views.map(({ text, value }) => (
        <button
          aria-pressed={value === props.chosen}
          className="compare-view"
          key={value}
          onClick={() => props.onChoose(value)}
          type="button"
        >
          {text}
        </button>
      ))}
    </fieldset>
  );
}

export function PickerGroup({ children, title }: PickerGroupProps): ReactNode {
  return (
    <section className="compare-group">
      <h3 className="compare-group-title">{title}</h3>
      {children}
    </section>
  );
}

export function PickerSheet(props: PickerSheetProps): ReactNode {
  const list = useRef<HTMLDivElement>(null);
  return (
    <div className="compare-picker" data-part="compare-picker">
      <div className="compare-head">
        <CompareButton
          label={props.backLabel}
          onPress={props.onBack}
          part="picker-back"
          shape={CompareShape.BACK}
        />
        <h2 className="compare-title">{props.title}</h2>
      </div>
      <div className="compare-search">{props.search}</div>
      <output className="compare-note" data-part="compare-note">
        {props.note}
      </output>
      <div className="compare-list" data-scroll-area="" ref={list}>
        <WindowBodyContext value={list}>{props.children}</WindowBodyContext>
      </div>
    </div>
  );
}

export function PickerNothing({ children }: PickerNothingProps): ReactNode {
  return <p data-part="compare-nothing">{children}</p>;
}

type CompareTopic = { isChosen: boolean; key: string; onPress: () => void; text: string };

type CompareTopicsProps = { topics: ReadonlyArray<CompareTopic> };

type CompareViewOption<T> = { text: string; value: T };

type CompareViewsProps<T> = {
  chosen: T;
  label: string;
  onChoose: (value: T) => void;
  views: ReadonlyArray<CompareViewOption<T>>;
};

type PickerGroupProps = { children: ReactNode; title: string };

type PickerNothingProps = { children: string };

type PickerSheetProps = {
  backLabel: string;
  children: ReactNode;
  note: string | null;
  onBack: () => void;
  search: ReactNode;
  title: string;
};
