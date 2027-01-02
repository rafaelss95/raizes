import type { ReactNode } from 'react';
import { comparedSites, otherSites, otherSiteSources } from '#source/client/about/other-sites';
import { CellTone, GroupedTable } from '#source/client/design-system/data-table';
import { List, ListLook } from '#source/client/design-system/list';
import { NoteCard, NoteCards } from '#source/client/design-system/note-card';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { HeadingSpace, Hint } from '#source/client/design-system/section-heading';
import { TitledSection } from '#source/client/design-system/titled-section';
import { aboutTexts } from '#source/client/texts/about-texts';
import { comparedRows, siteNames } from '#source/client/texts/site-comparison-texts';

const { best, bestHint, checked, purpose } = aboutTexts;
const columns = comparedSites.map((site) => siteNames[site]);
const rows = comparedRows(otherSites).map(({ cells, title, winners }) => ({
  cells: comparedSites.map((site) =>
    winners.includes(site)
      ? { note: best, text: cells[site], tone: CellTone.BEST }
      : { note: null, text: cells[site], tone: CellTone.USUAL },
  ),
  title,
}));

export function SitesTab(): ReactNode {
  return (
    <>
      <NoteCards.Introduction>{purpose}</NoteCards.Introduction>
      <TitledSection lead={bestHint} title={aboutTexts.sitesTitle}>
        <GroupedTable columns={columns} label={aboutTexts.sitesTitle} rows={rows} />
      </TitledSection>
      <TitledSection title={aboutTexts.usesTitle}>
        <NoteCards.Root>
          {comparedSites.map((site) => (
            <NoteCard
              key={site}
              label=""
              links={[]}
              text={aboutTexts.uses[site]}
              title={siteNames[site]}
              warnings={[]}
            />
          ))}
        </NoteCards.Root>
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
    </>
  );
}
