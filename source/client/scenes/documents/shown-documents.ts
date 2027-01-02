import type { FamilyDocument } from '#source/client/family/family-types';
import type { ReservedReader } from '#source/client/family/locked-document';
import { currentPreview, currentProfile } from '#source/client/access/access-role';
import { viewState } from '#source/client/app/view-state';
import { currentViewerId, isViewer } from '#source/client/app/viewer';
import { isReservedDocument } from '#source/client/family/document-access';
import { family } from '#source/client/family/family-store';
import { lockedDocument, opensReserved } from '#source/client/family/locked-document';
import { readerAs, readerOf } from '#source/client/scenes/documents/reserved-readers';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export function isLockedOnlyForOther(document: FamilyDocument): boolean {
  return isLockedFor(otherReader(), document);
}

export function shownDocument(document: FamilyDocument): FamilyDocument {
  return isLockedOnlyForOther(document) ? lockedDocument(document) : document;
}

export function shownDocuments(): ReadonlyArray<FamilyDocument> {
  const reader = otherReader();
  const { documents } = family();
  return reader == null
    ? documents
    : documents.map((document) =>
        isLockedFor(reader, document) ? lockedDocument(document) : document,
      );
}

function isLockedFor(reader: ReservedReader | null, document: FamilyDocument): boolean {
  return reader != null && isReservedDocument(document) && !opensReserved(document, reader);
}

function otherReader(): ReservedReader | null {
  const { rootId } = viewState;
  const preview = currentPreview();
  if (preview != null) {
    const { branches, permissions, personId } = preview;
    return readerAs({ branches, personId: personId ?? rootId }, permissions.reservedReach);
  }
  const isViewingAs =
    isOwnerProfile(currentProfile()) && currentViewerId() != null && !isViewer(rootId);
  return isViewingAs ? readerOf(rootId) : null;
}
