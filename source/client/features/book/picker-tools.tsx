import type { ReactNode } from 'react';
import type { ItemGrouping } from '#source/client/scenes/book/book-items';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { viewState } from '#source/client/app/view-state';
import { PanelHint } from '#source/client/design-system/cover-panel';
import { SearchField } from '#source/client/design-system/search-field';
import { ShortcutCards } from '#source/client/design-system/shortcut-cards';
import { Tabs } from '#source/client/design-system/tabs';
import {
  countText,
  groupingNames,
  partTexts,
  shortcutCount,
  shortcutHint,
  shortcutName,
} from '#source/client/features/book/picker-texts';
import {
  bookItems,
  groupingsOf,
  shortcutIds,
  shortcutsOf,
} from '#source/client/scenes/book/book-items';
import { measureChangedBook } from '#source/client/scenes/book/book-measure';
import { chooseItems, chosenIds, chosenShortcut } from '#source/client/scenes/book/book-selection';
import { bookPickerTexts, ownChoiceText } from '#source/client/texts/book-picker-texts';

export function PickerTools(props: PickerToolsProps): ReactNode {
  const { part } = props;
  const { rootId } = viewState;
  const chosen = chosenShortcut(part);
  return (
    <>
      <ShortcutCards
        cards={shortcutsOf[part].map((shortcut) => {
          const ids = shortcutIds(part, shortcut, rootId);
          return {
            count: shortcutCount(part, ids),
            isDisabled: ids.size === 0,
            name: shortcutName(part, shortcut),
            value: shortcut,
          };
        })}
        chosen={chosen}
        label={bookPickerTexts.shortcuts}
        onChoose={(shortcut) => {
          chooseItems(part, shortcutIds(part, shortcut, rootId));
          measureChangedBook();
        }}
      />
      <PanelHint>
        {chosen == null ? ownChoiceText(wholeCount(part)) : shortcutHint(part, chosen)}
      </PanelHint>
      <SearchField label={partTexts[part].search} onChange={props.onQuery} value={props.query} />
      <Tabs
        chosen={props.grouping}
        label={bookPickerTexts.grouping}
        onChoose={props.onGrouping}
        tabs={groupingsOf[part].map((grouping) => ({
          label: groupingNames[grouping],
          value: grouping,
        }))}
      />
    </>
  );
}

function wholeCount(part: PickedPart): string {
  const ids = bookItems(part, viewState.rootId).map(({ id }) => id);
  return countText(part, ids, chosenIds(part));
}

type PickerToolsProps = {
  grouping: ItemGrouping;
  onGrouping: (grouping: ItemGrouping) => void;
  onQuery: (query: string) => void;
  part: PickedPart;
  query: string;
};
