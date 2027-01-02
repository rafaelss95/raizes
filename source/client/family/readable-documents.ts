import type { FamilyDocument } from '#source/client/family/family-types';
import { isLockedDocument } from '#source/client/family/document-access';
import { family } from '#source/client/family/family-store';

export function readableDocuments(): ReadonlyArray<FamilyDocument> {
  return family().documents.filter((document) => !isLockedDocument(document));
}
