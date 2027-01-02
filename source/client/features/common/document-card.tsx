import type { ReactNode } from 'react';
import type { MediaFrame } from '#source/client/design-system/media-card';
import type { NoteBadgeProps } from '#source/client/design-system/note-badge';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { MediaCard, MediaState } from '#source/client/design-system/media-card';
import { BadgeTone } from '#source/client/design-system/note-badge';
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
      frame={props.frame}
      note={isLockedDocument(familyDocument) ? reservedDocumentText(familyDocument.year) : note}
      onPress={() => pageAction('openDocument')(familyDocument.id)}
      part="document"
      thumbnail={{
        address: familyDocument.thumbnail,
        height: props.height ?? USUAL_HEIGHT_IN_PIXELS,
        reservedLabel: documentTexts.reserved,
        state: mediaState(familyDocument),
      }}
      title={familyDocument.title}
    />
  );
}

function badgesOf({ badge, familyDocument }: DocumentCardProps): ReadonlyArray<NoteBadgeProps> {
  const clues =
    familyDocument.isClue === true ? [{ label: documentTexts.clue, tone: BadgeTone.WARNING }] : [];
  return badge == null ? clues : [...clues, { label: badge, tone: BadgeTone.PLAIN }];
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
  frame?: MediaFrame | undefined;
  height?: number | undefined;
  note?: string | undefined;
};
