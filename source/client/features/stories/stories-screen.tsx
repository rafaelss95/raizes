import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { useFamily } from '#source/client/app/use-page-state';
import { ChoicePills, ChoicePillsLook } from '#source/client/design-system/choice-pills';
import { GrowingList } from '#source/client/design-system/growing-list';
import { TabLevels } from '#source/client/design-system/tab-levels';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { PageWindow } from '#source/client/features/common/page-window';
import { bestList, discoveryList } from '#source/client/features/stories/discovery-list';
import { openStories } from '#source/client/features/stories/open-from-stories';
import { storyList } from '#source/client/features/stories/story-list';
import {
  shownStories,
  shownStoriesTabs,
  storiesTabValues,
} from '#source/client/stories/shown-stories';
import { StoriesTab } from '#source/client/stories/stories-tabs';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { windowTitles } from '#source/client/texts/window-titles';

const lists = {
  [StoriesTab.BEST]: bestList,
  [StoriesTab.BRANCHES]: storyList,
  [StoriesTab.DISCOVERIES]: discoveryList,
} as const satisfies Record<StoriesTab, (subject: string) => ReadonlyArray<GrowingSection>>;

export function StoriesScreen({ value }: ScreenProps): ReactNode {
  useFamily();
  const { subject, tab, topics } = shownStories(value);
  const sections = useMemo(() => lists[tab](subject), [subject, tab]);
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      title={windowTitles.stories}
      top={
        <TabLevels>
          <Tabs
            chosen={tab}
            label={storiesTexts.tabsLabel}
            onChoose={(next) => openStories(storiesTabValues[next])}
            tabs={shownStoriesTabs().map((each) => ({
              label: storiesTexts.tabs[each],
              value: each,
            }))}
          />
          {topics == null ? null : (
            <ChoicePills
              chosen={topics.chosen}
              label={topics.label}
              look={ChoicePillsLook.TOPIC}
              onChoose={openStories}
              options={topics.list}
            />
          )}
        </TabLevels>
      }
    >
      <GrowingList key={`${tab} ${subject}`} sections={sections} />
    </PageWindow>
  );
}
