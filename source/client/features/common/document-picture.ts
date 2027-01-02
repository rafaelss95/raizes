import type { MediaPicture } from '#source/client/design-system/media-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { MediaState } from '#source/client/design-system/media-card';
import { isLockedDocument, isReservedDocument } from '#source/client/family/document-access';
import { documentTexts } from '#source/client/texts/documents-texts';

export function documentPicture(familyDocument: FamilyDocument, height: number): MediaPicture {
  return {
    address: familyDocument.thumbnail,
    height,
    reservedLabel: documentTexts.reserved,
    state: mediaState(familyDocument),
  };
}

function mediaState(familyDocument: FamilyDocument): MediaState {
  if (isLockedDocument(familyDocument)) {
    return MediaState.LOCKED;
  }
  return isReservedDocument(familyDocument) ? MediaState.RESERVED : MediaState.OPEN;
}
