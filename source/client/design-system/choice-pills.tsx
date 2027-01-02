import type { ReactNode } from 'react';
import { LockDrawing } from '#source/client/design-system/lock-drawing';

export enum ChoicePillsLook {
  LEVEL = 'level',
  SPEED = 'speed',
  TABS = 'tabs',
}

const choiceClasses = {
  [ChoicePillsLook.LEVEL]: 'level-choice',
  [ChoicePillsLook.SPEED]: 'reading-speed text-tab',
  [ChoicePillsLook.TABS]: 'text-tab',
} satisfies Record<ChoicePillsLook, string>;

export function ChoicePills<T extends string>(props: ChoicePillsProps<T>): ReactNode {
  const { chosen, label, look, onChoose, options } = props;
  return (
    <fieldset aria-label={label} className="text-tabs" data-part={look}>
      {options.map(({ isLocked = false, text, value }) => (
        <button
          aria-pressed={value === chosen}
          className={choiceClasses[look]}
          key={value}
          onClick={() => onChoose(value)}
          type="button"
        >
          {isLocked ? <LockDrawing /> : null}
          {text}
        </button>
      ))}
    </fieldset>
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
