import type { ReactNode } from 'react';
import { otherSites, otherSiteSources } from '#source/client/about/other-sites';
import { ComparedPoints, ComparedSide } from '#source/client/design-system/compared-points';
import { List, ListLook } from '#source/client/design-system/list';
import { NoteCards } from '#source/client/design-system/note-card';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { HeadingSpace, Hint } from '#source/client/design-system/section-heading';
import { WindowHeight } from '#source/client/design-system/window';
import { PageWindow } from '#source/client/features/common/page-window';
import { aboutTexts } from '#source/client/texts/about-texts';
import { windowTitles } from '#source/client/texts/window-titles';

export function AboutScreen(): ReactNode {
  const { better, checked, different, here, introduction, there } = aboutTexts;
  return (
    <PageWindow height={WindowHeight.STEADY} title={windowTitles.about}>
      <NoteCards.Introduction>{introduction}</NoteCards.Introduction>
      <ComparedPoints
        labels={{ [ComparedSide.HERE]: here, [ComparedSide.THERE]: there }}
        points={different.points(otherSites)}
        sides={[ComparedSide.HERE, ComparedSide.THERE]}
        title={different.title}
      />
      <ComparedPoints
        labels={{ [ComparedSide.HERE]: here, [ComparedSide.THERE]: there }}
        points={better.points(otherSites)}
        sides={[ComparedSide.THERE, ComparedSide.HERE]}
        title={better.title}
      />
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
