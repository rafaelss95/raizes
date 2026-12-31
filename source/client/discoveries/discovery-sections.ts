import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { cardOf, toldCard } from '#source/client/discoveries/discovery-card';
import { DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { cityCards, nameCards } from '#source/client/discoveries/family-counts';
import { longestLifeCards, oldestBirthCards } from '#source/client/discoveries/life-records';
import {
  mostMarriagesCards,
  youngestMarriageCards,
} from '#source/client/discoveries/marriage-records';
import { withRemark } from '#source/client/discoveries/record-remarks';
import { family, findPerson, isGuest } from '#source/client/family/family-store';
import { DiscoveryTopic, RecordName } from '#source/client/family/family-types';
import { readableDocuments } from '#source/client/family/readable-documents';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

const YEAR_PATTERN = /\d{4}/u;
const caseTopics = [
  DiscoveryTopic.WORK,
  DiscoveryTopic.ABROAD,
  DiscoveryTopic.KIN,
  DiscoveryTopic.NICKNAME,
  DiscoveryTopic.DISPUTE,
  DiscoveryTopic.CRIME,
] as const;

export function discoverySections(tab: DiscoveryTab): ReadonlyArray<DiscoverySection> {
  const { topics } = discoveriesTexts;
  switch (tab) {
    case DiscoveryTab.CASES:
      return withCards(
        caseTopics.map((topic) => ({ cards: caseCards(topic), title: topics[topic] })),
      );
    case DiscoveryTab.RECORDS:
      return recordSections();
    case DiscoveryTab.SLAVERY:
      return withCards([
        { cards: toldCards(DiscoveryTopic.SLAVERY), title: topics[DiscoveryTopic.SLAVERY] },
      ]);
  }
}

function caseCards(topic: DiscoveryTopic): ReadonlyArray<DiscoveryCard> {
  const cards = toldCards(topic);
  const shouldTellNone = topic === DiscoveryTopic.CRIME && cards.length === 0 && !isGuest();
  return shouldTellNone ? [cardOf(discoveriesTexts.crimeAbsence)] : cards;
}

function isOfDeceased({ ownerIds }: FamilyDocument): boolean {
  return ownerIds.length > 0 && ownerIds.every((id) => findPerson(id)?.isDeceased === true);
}

function oldestDocumentCards(): ReadonlyArray<DiscoveryCard> {
  const dated = readableDocuments().flatMap((document) => {
    const [year] = YEAR_PATTERN.exec(document.year) ?? [];
    return year == null || !isOfDeceased(document) ? [] : [{ document, year }];
  });
  const [oldest] = dated.toSorted((one, other) => numberFrom(one.year) - numberFrom(other.year));
  if (oldest == null || isGuest()) {
    return [];
  }
  const { document, year } = oldest;
  const card = {
    documentIds: [document.id],
    label: discoveriesTexts.records.oldestDocument,
    personIds: document.ownerIds,
    title: discoveriesTexts.titled(document.title, year),
  };
  return [cardOf(withRemark(card, RecordName.OLDEST_DOCUMENT, document.id))];
}

function recordSections(): ReadonlyArray<DiscoverySection> {
  const { oldestSection, placesSection, topics } = discoveriesTexts;
  const lives = [
    longestLifeCards(),
    toldCards(DiscoveryTopic.LIFE),
    mostMarriagesCards(),
    youngestMarriageCards(),
  ].flat();
  return withCards([
    { cards: lives, title: topics[DiscoveryTopic.LIFE] },
    { cards: [nameCards(), cityCards()].flat(), title: placesSection },
    { cards: [oldestBirthCards(), oldestDocumentCards()].flat(), title: oldestSection },
  ]);
}

function toldCards(topic: DiscoveryTopic): ReadonlyArray<DiscoveryCard> {
  const { discoveries = [] } = family();
  return discoveries.flatMap((discovery) =>
    discovery.topic === topic ? [toldCard(discovery)] : [],
  );
}

function withCards(sections: ReadonlyArray<DiscoverySection>): ReadonlyArray<DiscoverySection> {
  return sections.filter(({ cards }) => cards.length > 0);
}

export type DiscoverySection = { cards: ReadonlyArray<DiscoveryCard>; title: string };
