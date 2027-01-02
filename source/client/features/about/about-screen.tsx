import type { ReactNode } from 'react';
import { otherSites, otherSiteSources } from '#source/client/about/other-sites';
import { ComparedPoints, ComparedSide } from '#source/client/design-system/compared-points';
import { List, ListLook } from '#source/client/design-system/list';
import { NoteCards } from '#source/client/design-system/note-card';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { HeadingSpace, Hint } from '#source/client/design-system/section-heading';
import { TitledSection } from '#source/client/design-system/titled-section';
import { WindowHeight } from '#source/client/design-system/window';
import { LevelMeanings } from '#source/client/features/common/level-guide';
import { PageWindow } from '#source/client/features/common/page-window';
import { aboutTexts } from '#source/client/texts/about-texts';
import { windowTitles } from '#source/client/texts/window-titles';

const { better, checked, different, here, introduction, levelsTitle, purpose, there } = aboutTexts;
const labels = { [ComparedSide.HERE]: here, [ComparedSide.THERE]: there } satisfies Record<
  ComparedSide,
  string
>;

export function AboutScreen(): ReactNode {
  return (
    <PageWindow height={WindowHeight.STEADY} title={windowTitles.about}>
      <NoteCards.Introduction>{introduction}</NoteCards.Introduction>
      <TitledSection title={levelsTitle}>
        <LevelMeanings person={null} />
      </TitledSection>
      <TitledSection lead={purpose} title={different.title}>
        <ComparedPoints
          labels={labels}
          points={different.points(otherSites)}
          sides={[ComparedSide.HERE, ComparedSide.THERE]}
        />
      </TitledSection>
      <TitledSection title={better.title}>
        <ComparedPoints
          labels={labels}
          points={better.points(otherSites)}
          sides={[ComparedSide.THERE, ComparedSide.HERE]}
        />
      </TitledSection>
      <Hint space={HeadingSpace.ABOVE}>{checked(otherSites)}</Hint>
      <List.Root look={ListLook.SPACED}>
        {otherSiteSources.map(({ address, name }) => (
          <List.Item key={address}>
            <OutsideLink address={address} look={OutsideLinkLook.SOURCE}>
              {name}
            </OutsideLink>
          </List.Item>
        ))}
      </List.Root>
    </PageWindow>
  );
}
