import type { ReactNode } from 'react';
import { pageAction } from '#source/client/app/page-actions';
import { PageSlot } from '#source/client/app/page-slots';
import { useShownView } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { ViewId } from '#source/client/app/view-state';
import { toggleFilters } from '#source/client/controls/filters-drawer';
import { filtersState } from '#source/client/controls/filters-state';
import { pressMenu } from '#source/client/controls/menu';
import { openSearch, searchShortcut } from '#source/client/controls/top-search';
import { HeaderPlace, HeaderToolLook, PageHeader } from '#source/client/design-system/page-header';
import { ToolIconName } from '#source/client/design-system/tool-icon';
import { SlotContent } from '#source/client/features/page-shell/slot-content';
import { activeFiltersText, controlsCopy, menuCopy } from '#source/client/texts/controls-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';

export function HeaderTools(): ReactNode {
  return (
    <>
      <PageHeader.Search
        icon={ToolIconName.SEARCH}
        label={pageShellTexts.searchFamily}
        onPress={openSearch}
        shortcut={useStore(searchShortcut)}
      />
      <FiltersButton />
      <PageHeader.Actions>
        <PageHeader.Tool
          hasWindow
          icon={ToolIconName.SEARCH}
          label={pageShellTexts.searchFamily}
          look={HeaderToolLook.SEARCH}
          name="search-button"
          onPress={openSearch}
        />
        <PageHeader.Place name={HeaderPlace.BELL}>
          <SlotContent name={PageSlot.BELL}>
            <FirstBell />
          </SlotContent>
        </PageHeader.Place>
        <PageHeader.Tool
          icon={ToolIconName.ADD}
          isFamilyOnly
          label={pageShellTexts.suggest}
          look={HeaderToolLook.SUGGESTION}
          name="suggestion-button"
          onPress={() => pageAction('openSuggestion')(null)}
        />
        <PageHeader.Place name={HeaderPlace.MENU}>
          <SlotContent name={PageSlot.MENU}>
            <FirstMenu />
          </SlotContent>
        </PageHeader.Place>
      </PageHeader.Actions>
    </>
  );
}

function FiltersButton(): ReactNode {
  const { filterCount, isOpen } = useStore(filtersState);
  return (
    <PageHeader.Filters
      count={filterCount === 0 ? null : String(filterCount)}
      isHidden={useShownView() === ViewId.FAMILY}
      isOpen={isOpen}
      label={activeFiltersText(filterCount)}
      onPress={toggleFilters}
    >
      {controlsCopy.filters}
    </PageHeader.Filters>
  );
}

function FirstBell(): ReactNode {
  return (
    <PageHeader.Tool
      icon={ToolIconName.BELL}
      isExpanded={false}
      isFamilyOnly
      label={pageShellTexts.notifications}
      look={HeaderToolLook.PLAIN}
      name="notifications-button"
      onPress={() => pageAction('toggleNotifications')()}
    />
  );
}

function FirstMenu(): ReactNode {
  return (
    <PageHeader.Tool
      controls="menu-list"
      icon={ToolIconName.MENU}
      isExpanded={false}
      label={menuCopy.open}
      look={HeaderToolLook.MENU}
      name="menu-button"
      onPress={pressMenu}
    />
  );
}
