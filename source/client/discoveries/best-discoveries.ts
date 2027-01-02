import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Family } from '#source/client/family/family-types';
import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { family, personOf } from '#source/client/family/family-store';
import { closestToViewerFirst } from '#source/client/family/viewer-family';
import { documentOwnerKinship } from '#source/client/scenes/documents/document-owner';

const FEWEST_DOCUMENTED = 3;
const bestTabs = [DiscoveryTab.RECORDS, DiscoveryTab.CASES, DiscoveryTab.WORK] as const;
const known = new WeakMap<Family, boolean>();

export function bestDiscoveries(): ReadonlyArray<DiscoveryCard> {
  const topics = bestTabs.flatMap((tab) =>
    discoverySections(tab).map(({ cards }) => cards.filter((card) => isWritten(card))),
  );
  const documented = topics.flatMap((cards) =>
    surestOf(cards.filter(({ documentIds }) => documentIds.length > 0)),
  );
  const bestCards = closestToViewerFirst(
    documented.length < FEWEST_DOCUMENTED
      ? topics.flatMap((cards) => surestOf(cards, ({ documentIds }) => documentIds.length > 0))
      : documented,
    ({ personIds }) => personIds,
  );
  known.set(family(), bestCards.length > 0);
  return bestCards;
}

export function hasBestDiscoveries(): boolean {
  return known.get(family()) ?? bestDiscoveries().length > 0;
}

export function subjectKinship({ personIds, title }: DiscoveryCard): string | null {
  const subjectIds = personIds.filter((id) => title.includes(personOf(id).name));
  return subjectIds.length === 1 ? documentOwnerKinship({ ownerIds: subjectIds }) : null;
}

function isWritten({ label, text, title }: DiscoveryCard): boolean {
  return [label, text, title].every((written) => written.length > 0);
}

function surestOf(
  cards: ReadonlyArray<DiscoveryCard>,
  isPreferred: (card: DiscoveryCard) => boolean = (): boolean => true,
): ReadonlyArray<DiscoveryCard> {
  const preferred = cards.filter((card) => isPreferred(card));
  const candidates = preferred.length === 0 ? cards : preferred;
  const surestFirst = candidates.toSorted(
    (one, other) => one.warnings.length - other.warnings.length,
  );
  const surest = closestToViewerFirst(surestFirst, ({ personIds }) => personIds).at(0);
  return surest == null ? [] : [surest];
}
