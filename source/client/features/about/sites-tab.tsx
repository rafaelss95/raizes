import type { ReactNode } from 'react';
import type { MarkCell } from '#source/client/design-system/data-table';
import {
  comparedSites,
  otherSites,
  otherSiteSources,
  SiteAnswer,
} from '#source/client/about/other-sites';
import { Mark, MarkLegend, MarkTable } from '#source/client/design-system/data-table';
import { List, ListLook } from '#source/client/design-system/list';
import { NoteCard, NoteCards } from '#source/client/design-system/note-card';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { HeadingSpace, Hint } from '#source/client/design-system/section-heading';
import { TitledSection } from '#source/client/design-system/titled-section';
import { aboutTexts } from '#source/client/texts/about-texts';
import {
  answerNames,
  comparedSubjects,
  siteNames,
} from '#source/client/texts/site-comparison-texts';

const marks = {
  [SiteAnswer.ABSENT]: Mark.ABSENT,
  [SiteAnswer.PARTLY]: Mark.PARTLY,
  [SiteAnswer.YES]: Mark.YES,
} satisfies Record<SiteAnswer, Mark>;
const answers = [SiteAnswer.YES, SiteAnswer.PARTLY, SiteAnswer.ABSENT] as const;
const columns = comparedSites.map((site) => siteNames[site]);
const rows = comparedSubjects.map(({ answers: given, title }) => ({
  cells: comparedSites.map((site) => markOf(given[site])),
  title,
}));
const uses = aboutTexts.uses(otherSites);

export function SitesTab(): ReactNode {
  return (
    <>
      <NoteCards.Introduction>{aboutTexts.purpose}</NoteCards.Introduction>
      <TitledSection title={aboutTexts.sitesTitle}>
        <MarkLegend marks={answers.map((answer) => markOf(answer))} />
        <MarkTable
          columns={columns}
          corner={aboutTexts.subject}
          label={aboutTexts.sitesTitle}
          rows={rows}
        />
      </TitledSection>
      <TitledSection title={aboutTexts.partlyTitle}>
        <NoteCards.Root>
          {aboutTexts.partly(otherSites).map(({ text, title }) => (
            <NoteCard key={title} label="" links={[]} text={text} title={title} warnings={[]} />
          ))}
        </NoteCards.Root>
      </TitledSection>
      <TitledSection title={aboutTexts.usesTitle}>
        <NoteCards.Root>
          {comparedSites.map((site) => (
            <NoteCard
              key={site}
              label=""
              links={[]}
              text={uses[site]}
              title={siteNames[site]}
              warnings={[]}
            />
          ))}
        </NoteCards.Root>
      </TitledSection>
      <Hint space={HeadingSpace.ABOVE}>{aboutTexts.checked(otherSites)}</Hint>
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

function markOf(answer: SiteAnswer): MarkCell {
  return { mark: marks[answer], name: answerNames[answer] };
}
