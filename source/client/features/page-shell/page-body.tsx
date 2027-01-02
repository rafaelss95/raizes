import type { ReactNode } from 'react';
import { PageHeader } from '#source/client/design-system/page-header';
import { PageLayout } from '#source/client/design-system/page-layout';
import { PageIsland, pageIslands } from '#source/client/features/page-shell/page-islands';
import { pageValues } from '#source/client/page/page-values';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function PageBody({ brandLabel, updateText }: PageBodyProps): ReactNode {
  return (
    <>
      <PageHeader.Root>
        <PageLayout.Names label={brandLabel} subtitle={pageCopy.subtitle} />
        <Island name={PageIsland.HEADER_TOOLS} />
      </PageHeader.Root>
      <PageLayout.Main>
        <Island name={PageIsland.VIEW_SWITCH} />
        <PageLayout.Stage>
          <Island name={PageIsland.READING_TOOLS} />
          <PageLayout.MapArea label={pageShellTexts.mapView} />
          <PageLayout.Tree3D label={pageCopy.tree3D(pageValues)} />
          <PageLayout.Viewport>
            <PageLayout.FanNote>{pageCopy.fanLegend}</PageLayout.FanNote>
            <PageLayout.Hint />
            <Island name={PageIsland.TREE_TOOLS} />
          </PageLayout.Viewport>
        </PageLayout.Stage>
        <PageLayout.Panel />
      </PageLayout.Main>
      <PageLayout.Footer>{updateText}</PageLayout.Footer>
      <PageLayout.Shapes />
      <PageLayout.Layers />
      <PageLayout.Failure
        action={pageCopy.tryAgain}
        text={pageCopy.startFailureText}
        title={pageCopy.startFailureTitle}
      />
    </>
  );
}

function Island({ name }: IslandProps): ReactNode {
  return <PageLayout.Island name={name}>{pageIslands[name]}</PageLayout.Island>;
}

type IslandProps = { name: PageIsland };

type PageBodyProps = { brandLabel: string; updateText: string };
