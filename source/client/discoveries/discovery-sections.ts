import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { PreparationStep } from '#source/client/app/preparation-step';
import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import { preparationSteps } from '#source/client/app/preparation-step';
import { currentViewerId } from '#source/client/app/viewer';
import { birthplaceCards } from '#source/client/discoveries/birthplace-cards';
import { nicknameCards, workCards } from '#source/client/discoveries/detail-cards';
import { cardOf, toldCard } from '#source/client/discoveries/discovery-card';
import { DiscoveryTab, discoveryTabs } from '#source/client/discoveries/discovery-tabs';
import {
  isOfDeceased,
  otherCaseCards,
  otherPrisonCards,
  otherSlaveryCards,
} from '#source/client/discoveries/document-cards';
import { cityCards, nameCards } from '#source/client/discoveries/family-counts';
import { ageGapCards, cousinCards, twinCards } from '#source/client/discoveries/kin-records';
import { longestLifeCards, oldestBirthCards } from '#source/client/discoveries/life-records';
import {
  longestMarriageCards,
  mostMarriagesCards,
  youngestMarriageCards,
} from '#source/client/discoveries/marriage-records';
import { withRemark } from '#source/client/discoveries/record-remarks';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { family, isGuest } from '#source/client/family/family-store';
import { DiscoveryTopic, RecordName } from '#source/client/family/family-types';
import { readableDocuments } from '#source/client/family/readable-documents';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

const YEAR_PATTERN = /\d{4}/u;
const caseTopics = [
  DiscoveryTopic.ABROAD,
  DiscoveryTopic.KIN,
  DiscoveryTopic.NICKNAME,
  DiscoveryTopic.DISPUTE,
  DiscoveryTopic.CRIME,
] as const;
const sectionsOfViewer = rememberedByPerson(
  () => new Map<DiscoveryTab, ReadonlyArray<DiscoverySection>>(),
);

export function discoverySections(tab: DiscoveryTab): ReadonlyArray<DiscoverySection> {
  const ofTabs = sectionsOfViewer(currentViewerId() ?? '');
  const sections = ofTabs.get(tab) ?? writtenSections(tab);
  ofTabs.set(tab, sections);
  return sections;
}

export function discoverySteps(): ReadonlyArray<PreparationStep> {
  return preparationSteps(discoveryTabs, discoverySections);
}

function writtenSections(tab: DiscoveryTab): ReadonlyArray<DiscoverySection> {
  const { topics } = discoveriesTexts;
  switch (tab) {
    case DiscoveryTab.CASES:
      return withCards(
        caseTopics.map((topic) => ({ cards: caseCards(topic), title: topics[topic] })),
      );
    case DiscoveryTab.MISTAKES:
      return withCards([
        { cards: toldCards(DiscoveryTopic.MISTAKE), title: topics[DiscoveryTopic.MISTAKE] },
      ]);
    case DiscoveryTab.RECORDS:
      return recordSections();
    case DiscoveryTab.SLAVERY:
      return withCards([
        {
          cards: [toldCards(DiscoveryTopic.SLAVERY), otherSlaveryCards()].flat(),
          title: topics[DiscoveryTopic.SLAVERY],
        },
      ]);
    case DiscoveryTab.WORK:
      return withCards([
        {
          cards: [workCards(), toldCards(DiscoveryTopic.WORK)].flat(),
          title: topics[DiscoveryTopic.WORK],
        },
      ]);
  }
}

function caseCards(topic: CaseTopic): ReadonlyArray<DiscoveryCard> {
  const told = toldCards(topic);
  switch (topic) {
    case DiscoveryTopic.ABROAD:
      return [birthplaceCards(), told].flat();
    case DiscoveryTopic.CRIME:
      return [told.length === 0 ? crimeAbsenceCards() : told, otherPrisonCards()].flat();
    case DiscoveryTopic.DISPUTE:
      return [told, otherCaseCards()].flat();
    case DiscoveryTopic.KIN:
      return [twinCards(), told, ageGapCards(), cousinCards()].flat();
    case DiscoveryTopic.NICKNAME:
      return [nicknameCards(), told].flat();
  }
}

function crimeAbsenceCards(): ReadonlyArray<DiscoveryCard> {
  return isGuest() ? [] : [cardOf(discoveriesTexts.crimeAbsence)];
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
    longestMarriageCards(),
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

type CaseTopic = (typeof caseTopics)[number];

export type DiscoverySection = { cards: ReadonlyArray<DiscoveryCard>; title: string };
