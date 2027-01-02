import type { FamilyDocument, Person, PersonLink } from '#source/client/family/family-types';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';

export function documentsOf(id: string): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter(({ people }) => people.includes(id));
}

export function linksWithoutDocument(person: Person): ReadonlyArray<PersonLink> {
  return documentsOf(person.id).length === 0
    ? person.links
    : person.links.filter((link) => link.isInDocuments !== true);
}
