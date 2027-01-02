import type { ReactNode } from 'react';
import '#source/client/design-system/shortcut-cards.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function ShortcutCards<T extends string>(props: ShortcutCardsProps<T>): ReactNode {
  return (
    <fieldset aria-label={props.label} className="book-shortcuts">
      {props.cards.map(({ count, isDisabled, name, value }) => (
        <button
          aria-pressed={value === props.chosen}
          className="book-shortcut"
          disabled={isDisabled}
          key={value}
          onClick={() => props.onChoose(value)}
          type="button"
        >
          <Words tag={WordsTag.NAME}>{name}</Words>
          <Words className="book-shortcut-count" tag={WordsTag.NOTE}>
            {count}
          </Words>
        </button>
      ))}
    </fieldset>
  );
}

type ShortcutCard<T extends string> = {
  count: string;
  isDisabled: boolean;
  name: string;
  value: T;
};

type ShortcutCardsProps<T extends string> = {
  cards: ReadonlyArray<ShortcutCard<T>>;
  chosen: T | null;
  label: string;
  onChoose: (value: T) => void;
};
