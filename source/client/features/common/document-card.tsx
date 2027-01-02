import type { ReactNode } from 'react';
import type { MediaBadge } from '#source/client/design-system/media-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { BadgeTone, MediaCard, MediaState } from '#source/client/design-system/media-card';
import { isLockedDocument, isReservedDocument } from '#source/client/family/document-access';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { documentTexts, reservedDocumentText } from '#source/client/texts/documents-texts';

const USUAL_HEIGHT_IN_PIXELS = 60;

export function DocumentCard(props: DocumentCardProps): ReactNode {
  const { familyDocument } = props;
  const note = props.note ?? ownerAndYear(familyDocument);
  return (
    <MediaCard
      badges={badgesOf(props)}
      note={isLockedDocument(familyDocument) ? reservedDocumentText(familyDocument.year) : note}
      onPress={props.onPress ?? ((): void => openDocument(props))}
      part="document"
      thumbnail={{
        address: familyDocument.thumbnail,
        height: props.height ?? USUAL_HEIGHT_IN_PIXELS,
        reservedLabel: documentTexts.reserved,
        state: mediaState(familyDocument),
      }}
      title={props.title ?? familyDocument.title}
    />
  );
}

function badgesOf({ badge, familyDocument }: DocumentCardProps): ReadonlyArray<MediaBadge> {
  const clues =
    familyDocument.isClue === true ? [{ label: documentTexts.clue, tone: BadgeTone.WARNING }] : [];
  return badge == null ? clues : [...clues, { label: badge, tone: BadgeTone.PLAIN }];
}

function openDocument({ familyDocument, searchText }: DocumentCardProps): void {
  if (searchText == null) {
    pageAction('openDocument')(familyDocument.id);
  } else {
    pageAction('openDocument')(familyDocument.id, { searchText });
  }
}

function mediaState(familyDocument: FamilyDocument): MediaState {
  if (isLockedDocument(familyDocument)) {
    return MediaState.LOCKED;
  }
  return isReservedDocument(familyDocument) ? MediaState.RESERVED : MediaState.OPEN;
}

type DocumentCardProps = {
  badge?: string | undefined;
  familyDocument: FamilyDocument;
  height?: number | undefined;
  note?: string | undefined;
  onPress?: (() => void) | undefined;
  searchText?: string | undefined;
  title?: string | undefined;
};
