import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { FoundItem, FoundSection } from '#source/client/archive/found-sections';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { ArchiveState } from '#source/client/features/archive/archive-state';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { archiveFields } from '#source/client/archive/archive-fields';
import { foundSections } from '#source/client/archive/found-sections';
import { Button } from '#source/client/design-system/button';
import { CardGrid } from '#source/client/design-system/card-grid';
import { EmptyNote } from '#source/client/design-system/empty-note';
import { GrowingList } from '#source/client/design-system/growing-list';
import { ResultBar } from '#source/client/design-system/result-bar';
import { SearchField } from '#source/client/design-system/search-field';
import { WindowHeight, WindowTop, WindowWidth } from '#source/client/design-system/window';
import { ArchiveItemCard } from '#source/client/features/archive/archive-item-card';
import {
  filteredState,
  isWholeList,
  listKeyOf,
  openedState,
} from '#source/client/features/archive/archive-state';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { PageWindow } from '#source/client/features/common/page-window';
import { archiveTexts, sourceCountText } from '#source/client/texts/archive-texts';
import { compareTexts } from '#source/client/texts/compare-texts';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { windowTitles } from '#source/client/texts/window-titles';

export function ArchiveScreen({ value }: ScreenProps): ReactNode {
  const [state, setState] = useState(() => openedState(value));
  if (state.value !== value) {
    setState(openedState(value));
  }
  const { filter, nearSections, query, sections } = state;
  const isWhole = isWholeList(state);
  const found = useMemo(
    () => foundSections(sections, filter, query.trim()),
    [filter, query, sections],
  );
  const shown = useMemo(
    () => (isWhole ? [foundSections(nearSections, filter, ''), found].flat() : found),
    [filter, found, isWhole, nearSections],
  );
  const show = (changed: ArchiveState): void => {
    setState(changed);
    openedWindow(WindowName.ARCHIVE, changed.value);
  };
  const isEmpty = sections.length === 0;
  const listKey = listKeyOf(state);
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      listKey={listKey}
      title={windowTitles.archive}
      top={isEmpty ? null : <ArchiveTools count={countOf(found)} onChange={show} state={state} />}
      topLook={WindowTop.TOOLS}
      width={WindowWidth.WIDE}
    >
      {found.length === 0 ? (
        <EmptyNote>{isEmpty ? archiveTexts.nothingYet : archiveTexts.nothingFound}</EmptyNote>
      ) : (
        <FoundList found={shown} key={listKey} searchText={query} />
      )}
    </PageWindow>
  );
}

function ArchiveTools({ count, onChange, state }: ArchiveToolsProps): ReactNode {
  return (
    <>
      <SearchField
        label={archiveTexts.search}
        onChange={(query) => onChange({ ...state, query })}
        value={state.query}
      />
      <FilterFields
        fields={archiveFields(state.lists, state.filter, (changes) =>
          onChange(filteredState(state, changes)),
        )}
      />
      <ResultBar
        clear={
          isWholeList(state)
            ? null
            : { label: controlsCopy.clearFilters, onPress: () => onChange(openedState('')) }
        }
        count={sourceCountText(count)}
      >
        <Button onPress={() => pageAction('openCompare')()} part="compare">
          {compareTexts.compare}
        </Button>
      </ResultBar>
    </>
  );
}

function FoundList({ found, searchText }: FoundListProps): ReactNode {
  const sections = useMemo(
    () => found.map((section) => drawnSection(section, searchText)),
    [found, searchText],
  );
  return <GrowingList sections={sections} />;
}

function drawnSection({ items, title }: FoundSection, searchText: string): GrowingSection {
  return {
    frame: (rows) => <CardGrid.Section title={title}>{rows}</CardGrid.Section>,
    key: title,
    rows: items.map((found) => () => drawnItem(found, searchText)),
  };
}

function drawnItem(found: FoundItem, searchText: string): ReactNode {
  const { address, title } = found.item.main;
  return <ArchiveItemCard found={found} key={`${title} ${address}`} searchText={searchText} />;
}

function countOf(found: ReadonlyArray<FoundSection>): number {
  return found.flatMap(({ items }) => items).length;
}

type ArchiveToolsProps = {
  count: number;
  onChange: (state: ArchiveState) => void;
  state: ArchiveState;
};

type FoundListProps = { found: ReadonlyArray<FoundSection>; searchText: string };
