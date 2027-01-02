import type { ReactNode } from 'react';
import { ChoiceButtons } from '#source/client/design-system/choice-buttons';
import { LockDrawing } from '#source/client/design-system/lock-drawing';
import '#source/client/design-system/topic-chips.css';

export enum ChoicePillsLook {
  COMPARE = 'compare',
  LEVEL = 'level',
  SPEED = 'speed',
  TABS = 'tabs',
  TOPIC = 'topic',
}

const looks: Record<ChoicePillsLook, LookParts> = {
  [ChoicePillsLook.COMPARE]: { choice: 'compare-view', group: 'compare-views' },
  [ChoicePillsLook.LEVEL]: { choice: 'level-choice', group: 'text-tabs' },
  [ChoicePillsLook.SPEED]: { choice: 'reading-speed text-tab', group: 'text-tabs' },
  [ChoicePillsLook.TABS]: { choice: 'text-tab', group: 'text-tabs' },
  [ChoicePillsLook.TOPIC]: { choice: 'topic-chip', group: 'topic-chips', place: 'topic-place' },
};

export function ChoicePills<T extends string>(props: ChoicePillsProps<T>): ReactNode {
  const { chosen, label, look, onChoose, options } = props;
  const { choice, group, place } = looks[look];
  const pills = (
    <ChoiceButtons
      choiceClass={choice}
      choices={options.map(({ isLocked = false, text, value }) => ({
        content: isLocked ? <LockedText text={text} /> : text,
        value,
      }))}
      chosen={chosen}
      groupClass={group}
      label={label}
      onChoose={onChoose}
      part={look}
    />
  );
  return place == null ? pills : <div className={place}>{pills}</div>;
}

function LockedText({ text }: LockedTextProps): ReactNode {
  return (
    <>
      <LockDrawing />
      {text}
    </>
  );
}

type ChoicePill<T> = { isLocked?: boolean; text: string; value: T };

type ChoicePillsProps<T> = {
  chosen: T;
  label: string;
  look: ChoicePillsLook;
  onChoose: (value: T) => void;
  options: ReadonlyArray<ChoicePill<T>>;
};

type LockedTextProps = { text: string };

type LookParts = { choice: string; group: string; place?: string };
