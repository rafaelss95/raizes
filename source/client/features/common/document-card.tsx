import type { ReactNode } from 'react';
import type { MediaBadge, MediaFrame } from '#source/client/design-system/media-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { BadgeTone, MediaCard } from '#source/client/design-system/media-card';
import { isLockedDocument } from '#source/client/family/document-access';
import { clueBadges, documentPicture } from '#source/client/features/common/document-picture';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { reservedDocumentText } from '#source/client/texts/documents-texts';

export function DocumentCard(props: DocumentCardProps): ReactNode {
  const { familyDocument } = props;
  const note = props.note ?? ownerAndYear(familyDocument);
  return (
    <MediaCard
      badges={badgesOf(props)}
      frame={props.frame}
      note={isLockedDocument(familyDocument) ? reservedDocumentText(familyDocument.year) : note}
      onPress={() => openDocument(props)}
      part="document"
      thumbnail={documentPicture(familyDocument, props.height)}
      title={props.title ?? familyDocument.title}
    />
  );
}

function badgesOf({ badge, familyDocument }: DocumentCardProps): ReadonlyArray<MediaBadge> {
  const clues = clueBadges(familyDocument);
  return badge == null ? clues : [...clues, { label: badge, tone: BadgeTone.PLAIN }];
}

function openDocument({ familyDocument, personId, searchText }: DocumentCardProps): void {
  if (personId != null) {
    pageAction('openDocument')(familyDocument.id, { personId });
  } else if (searchText == null) {
    pageAction('openDocument')(familyDocument.id);
  } else {
    pageAction('openDocument')(familyDocument.id, { searchText });
  }
}

type DocumentCardProps = {
  badge?: string | undefined;
  familyDocument: FamilyDocument;
  frame?: MediaFrame | undefined;
  height?: number | undefined;
  note?: string | undefined;
  personId?: string | undefined;
  searchText?: string | undefined;
  title?: string | undefined;
};
