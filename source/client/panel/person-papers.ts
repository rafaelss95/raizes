import type { FamilyDocument, Person, PersonLink } from '#source/client/family/family-types';
import { documentLabel } from '#source/client/family/document-label';
import { addressesInSources } from '#source/client/panel/source-links';
import { documentsOf, linksWithoutDocument } from '#source/client/scenes/documents/document-cards';

export function papersOf(person: Person): PersonPapers {
  const { id, sources = [] } = person;
  const documents = documentsOf(id);
  const told = new Set(documents.flatMap((document) => [documentLabel(document), document.title]));
  const addresses = addressesInSources(sources);
  return {
    documents,
    links: linksWithoutDocument(person).filter(({ address }) => !addresses.has(address)),
    sources: sources.filter((source) => !told.has(source)),
  };
}

type PersonPapers = {
  documents: ReadonlyArray<FamilyDocument>;
  links: ReadonlyArray<PersonLink>;
  sources: ReadonlyArray<string>;
};
