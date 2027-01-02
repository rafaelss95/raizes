import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { family, findPerson } from '#source/client/family/family-store';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

const { otherDocuments } = discoveriesTexts;

export function isOfDeceased({ ownerIds }: FamilyDocument): boolean {
  return ownerIds.length > 0 && ownerIds.every((id) => findPerson(id)?.isDeceased === true);
}

export function otherCaseCards(): ReadonlyArray<DiscoveryCard> {
  const { lawsuits } = otherDocuments;
  return cardAbout(lawsuits, ({ kind, title }) => lawsuits.pattern.test(`${kind} ${title}`));
}

export function otherPrisonCards(): ReadonlyArray<DiscoveryCard> {
  const { prisons } = otherDocuments;
  return cardAbout(prisons, ({ title }) => prisons.pattern.test(title));
}

export function otherSlaveryCards(): ReadonlyArray<DiscoveryCard> {
  const { slavery } = otherDocuments;
  return cardAbout(slavery, ({ modernText }) => slavery.pattern.test(modernText));
}

function cardAbout(
  { text, title }: OtherDocuments,
  isAbout: (document: FamilyDocument) => boolean,
): ReadonlyArray<DiscoveryCard> {
  const { discoveries = [], documents } = family();
  const stories = discoveries.filter(({ topic }) => topic !== DiscoveryTopic.MISTAKE);
  const told = new Set(stories.flatMap(({ documentIds }) => documentIds));
  const others = documents.filter(
    (document) => !told.has(document.id) && isOfDeceased(document) && isAbout(document),
  );
  return others.length === 0
    ? []
    : [cardOf({ documentIds: others.map(({ id }) => id), text, title })];
}

type OtherDocuments = { text: string; title: string };
