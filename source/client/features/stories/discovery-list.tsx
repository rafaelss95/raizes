import type { ReactNode } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { NoteCardLink } from '#source/client/design-system/note-card';
import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { DiscoveryLink } from '#source/client/discoveries/discovery-links';
import { pageAction } from '#source/client/app/page-actions';
import { personAddress } from '#source/client/app/page-address';
import { NoteCard, NoteCardLook, NoteCards } from '#source/client/design-system/note-card';
import { Section, SectionLook } from '#source/client/design-system/section';
import { bestDiscoveries, subjectKinship } from '#source/client/discoveries/best-discoveries';
import { DiscoveryLinkKind, discoveryLinkRows } from '#source/client/discoveries/discovery-links';
import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { shownTab } from '#source/client/discoveries/discovery-topics';
import { openPersonFromStories } from '#source/client/features/stories/open-from-stories';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

const LINE_BREAK = '\n';

export function bestList(): ReadonlyArray<GrowingSection> {
  return [
    {
      frame: (rows) => <NoteCards.Root look={NoteCardLook.LARGE}>{rows}</NoteCards.Root>,
      key: 'best',
      rows: bestDiscoveries().map(
        (card) => (): ReactNode => discoveryNote(card, subjectKinship(card)),
      ),
    },
  ];
}

export function discoveryList(wanted: string): ReadonlyArray<GrowingSection> {
  const tab = shownTab(wanted);
  switch (tab) {
    case DiscoveryTab.CASES:
    case DiscoveryTab.MISTAKES:
    case DiscoveryTab.RECORDS:
      return titledList(tab);
    case DiscoveryTab.SLAVERY:
      return slaveryList();
    case DiscoveryTab.WORK:
      return titledList(tab);
  }
}

function discoveryNote(card: DiscoveryCard, kinship: string | null = null): ReactNode {
  const { account, documentIds, label, personIds, text, title, warnings } = card;
  return (
    <NoteCard
      key={[label, title, personIds, documentIds].flat().join(' ')}
      label={label}
      links={discoveryLinkRows(card).map((row) => ({
        label: row.label,
        links: row.links.map((link) => shownLink(link)),
      }))}
      paragraphs={account.length === 0 ? [] : account.split(LINE_BREAK)}
      subtitle={kinship ?? ''}
      text={text}
      title={title}
      warnings={warnings}
    />
  );
}

function shownLink({ id, kind, text, title }: DiscoveryLink): NoteCardLink {
  switch (kind) {
    case DiscoveryLinkKind.DOCUMENT:
      return { key: id, label: title, onPress: () => pageAction('openDocument')(id), text };
    case DiscoveryLinkKind.PERSON:
      return {
        address: personAddress(id),
        key: id,
        menuTarget: id,
        onPress: () => openPersonFromStories(id),
        text,
      };
  }
}

function slaveryList(): ReadonlyArray<GrowingSection> {
  return [
    {
      frame: (rows) => (
        <>
          <NoteCards.Introduction>{discoveriesTexts.slaveryIntroduction}</NoteCards.Introduction>
          <NoteCards.Root>{rows}</NoteCards.Root>
        </>
      ),
      key: DiscoveryTab.SLAVERY,
      rows: discoverySections(DiscoveryTab.SLAVERY).flatMap(({ cards }) =>
        cards.map((card) => (): ReactNode => discoveryNote(card)),
      ),
    },
  ];
}

function titledList(tab: DiscoveryTab): ReadonlyArray<GrowingSection> {
  return discoverySections(tab).map(({ cards, title }) => ({
    frame: (rows) => (
      <Section look={SectionLook.CARDS} title={title}>
        <NoteCards.Root>{rows}</NoteCards.Root>
      </Section>
    ),
    key: title,
    rows: cards.map((card) => (): ReactNode => discoveryNote(card)),
  }));
}
