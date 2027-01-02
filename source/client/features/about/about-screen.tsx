import type { ReactNode } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { AboutTab, isAboutTab } from '#source/client/about/about-tabs';
import { pageAction } from '#source/client/app/page-actions';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight, WindowTop } from '#source/client/design-system/window';
import { LevelsTab } from '#source/client/features/about/levels-tab';
import { SitesTab } from '#source/client/features/about/sites-tab';
import { PageWindow } from '#source/client/features/common/page-window';
import { aboutTexts } from '#source/client/texts/about-texts';
import { windowTitles } from '#source/client/texts/window-titles';

const bodies = { [AboutTab.LEVELS]: LevelsTab, [AboutTab.SITES]: SitesTab } satisfies Record<
  AboutTab,
  () => ReactNode
>;
const tabs = Object.values(AboutTab).map((value) => ({ label: aboutTexts.tabs[value], value }));

export function AboutScreen({ value }: ScreenProps): ReactNode {
  const tab = isAboutTab(value) ? value : AboutTab.LEVELS;
  const Body = bodies[tab];
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      listKey={tab}
      title={windowTitles.about}
      top={
        <Tabs
          chosen={tab}
          label={aboutTexts.tabsLabel}
          onChoose={(next) => pageAction('openAbout')(next)}
          tabs={tabs}
        />
      }
      topLook={WindowTop.TABS}
    >
      <Body />
    </PageWindow>
  );
}
