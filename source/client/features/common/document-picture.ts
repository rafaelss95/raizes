import type { MediaBadge, MediaPicture } from '#source/client/design-system/media-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { BadgeTone, MediaState } from '#source/client/design-system/media-card';
import { isLockedDocument, isReservedDocument } from '#source/client/family/document-access';
import { documentTexts } from '#source/client/texts/documents-texts';

const USUAL_HEIGHT_IN_PIXELS = 60;

export function clueBadges({ isClue }: FamilyDocument): ReadonlyArray<MediaBadge> {
  return isClue === true ? [{ label: documentTexts.clue, tone: BadgeTone.WARNING }] : [];
}

export function documentPicture(
  familyDocument: FamilyDocument,
  height = USUAL_HEIGHT_IN_PIXELS,
): MediaPicture {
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
