import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { ItemGroup } from '#source/client/scenes/book/book-items';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { CoverPanel } from '#source/client/design-system/cover-panel';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { partNames } from '#source/client/features/book/part-names';
import { PickedGroup } from '#source/client/features/book/picked-group';
import { PickerTools } from '#source/client/features/book/picker-tools';
import {
  bookItems,
  groupedItems,
  isItemMatch,
  ItemGrouping,
} from '#source/client/scenes/book/book-items';
import { measureChangedBook } from '#source/client/scenes/book/book-measure';
import { chosenIds, turnItems } from '#source/client/scenes/book/book-selection';
import { bookPickerTexts } from '#source/client/texts/book-picker-texts';

const closedKeys: ReadonlySet<string> = new Set();

export function PartPicker({ part, total }: PartPickerProps): ReactNode {
  const [grouping, setGrouping] = useState(ItemGrouping.GENERATION);
  const [openKeys, setOpenKeys] = useState(closedKeys);
  const [query, setQuery] = useState('');
  const wanted = query.trim();
  const groups = usePickedGroups(part, grouping, wanted);
  const chosen = chosenIds(part);
  return (
    <CoverPanel
      backLabel={bookPickerTexts.back}
      doneLabel={bookPickerTexts.done}
      listKey={`${grouping} ${query}`}
      note={total}
      onLeave={leave}
      title={partNames[part]}
      tools={
        <PickerTools
          grouping={grouping}
          onGrouping={(next) => {
            setGrouping(next);
            setOpenKeys(closedKeys);
          }}
          onQuery={setQuery}
          part={part}
          query={query}
        />
      }
    >
      {groups.map((group) => (
        <PickedGroup
          chosen={chosen}
          group={group}
          isOpen={wanted.length > 0 || openKeys.has(group.key)}
          key={group.key}
          onOpen={() => setOpenKeys(turnedKeys(openKeys, group.key))}
          onTurn={(ids) => {
            turnItems(part, ids);
            measureChangedBook();
          }}
          part={part}
        />
      ))}
      {groups.length === 0 ? <NothingFound /> : null}
    </CoverPanel>
  );
}

function leave(): void {
  showWindow(WindowName.BOOK, '');
}

function NothingFound(): ReactNode {
  return (
    <EmptyState
      hint={bookPickerTexts.nothingFoundHint}
      picture={EmptyPicture.LENS}
      title={bookPickerTexts.nothingFound}
    />
  );
}

function turnedKeys(keys: ReadonlySet<string>, key: string): ReadonlySet<string> {
  return keys.has(key)
    ? new Set([...keys].filter((other) => other !== key))
    : new Set(keys).add(key);
}

function usePickedGroups(
  part: PickedPart,
  grouping: ItemGrouping,
  wanted: string,
): ReadonlyArray<ItemGroup> {
  const { rootId } = viewState;
  return useMemo(() => {
    const items = bookItems(part, rootId).filter((item) => isItemMatch(item, wanted));
    return groupedItems(items, grouping, rootId);
  }, [grouping, part, rootId, wanted]);
}

type PartPickerProps = { part: PickedPart; total: string };
