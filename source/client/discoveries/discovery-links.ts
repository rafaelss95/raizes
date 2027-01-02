import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import { family, personOf } from '#source/client/family/family-store';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';

export enum DiscoveryLinkKind {
  DOCUMENT = 'document',
  PERSON = 'person',
}

export function discoveryLinkRows({
  documentIds,
  personIds,
}: DiscoveryCard): ReadonlyArray<DiscoveryLinkRow> {
  const rows = [documentRow(documentIds), personRow(personIds)];
  const unlabeled = rows.flatMap(({ label, links }) => (label.length === 0 ? links : []));
  const labeled = rows.filter(({ label }) => label.length > 0);
  return [{ label: '', links: unlabeled }, ...labeled].filter(({ links }) => links.length > 0);
}

function documentRow(ids: ReadonlyArray<string>): DiscoveryLinkRow {
  const documents = family().documents.filter(({ id }) => ids.includes(id));
  const { documentLabel, documentsLabel } = discoveriesTexts;
  const isSingle = documents.length === 1;
  const hasOwnYears = new Set(documents.map(({ year }) => year)).size === documents.length;
  const links = documents
    .toSorted((one, other) => one.year.localeCompare(other.year))
    .map(({ id, title, year }) => {
      const ownText = hasOwnYears ? year : title;
      return {
        id,
        kind: DiscoveryLinkKind.DOCUMENT,
        text: isSingle ? documentLabel : ownText,
        title,
      };
    });
  return { label: isSingle ? '' : documentsLabel, links };
}

function personRow(ids: ReadonlyArray<string>): DiscoveryLinkRow {
  const { peopleLabel, personLabel } = discoveriesTexts;
  const isSingle = ids.length === 1;
  const links = ids.map((id) => {
    const { name } = personOf(id);
    return { id, kind: DiscoveryLinkKind.PERSON, text: isSingle ? personLabel : name, title: name };
  });
  return { label: isSingle ? '' : peopleLabel, links };
}

export type DiscoveryLink = { id: string; kind: DiscoveryLinkKind; text: string; title: string };

export type DiscoveryLinkRow = { label: string; links: ReadonlyArray<DiscoveryLink> };
