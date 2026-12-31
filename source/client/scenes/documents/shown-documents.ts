import type { FamilyDocument } from '#source/client/family/family-types';
import { isOwner } from '#source/client/access/admin-badge';
import { viewState } from '#source/client/app/view-state';
import { currentViewerId, isViewer } from '#source/client/app/viewer';
import { family } from '#source/client/family/family-store';
import { isCitedIn, lockedDocument } from '#source/client/family/locked-document';

export function isLockedOnlyForOther(document: FamilyDocument): boolean {
  const { rootId } = viewState;
  const isViewingAs = isOwner() && currentViewerId() != null && !isViewer(rootId);
  return (
    isViewingAs &&
    document.isLocked !== true &&
    document.isReserved === true &&
    !isCitedIn(document, rootId)
  );
}

export function shownDocument(document: FamilyDocument): FamilyDocument {
  return isLockedOnlyForOther(document) ? lockedDocument(document) : document;
}

export function shownDocuments(): ReadonlyArray<FamilyDocument> {
  return family().documents.map((document) => shownDocument(document));
}
