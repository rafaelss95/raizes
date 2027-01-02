import type { FamilyDocument } from '#source/client/family/family-types';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';

export function documentsOf(id: string): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter(({ people }) => people.includes(id));
}
