import type { FamilyDocument } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';

export function readableDocuments(): ReadonlyArray<FamilyDocument> {
  return family().documents.filter(({ isLocked }) => isLocked !== true);
}
