import type { ReactNode } from 'react';
import type { MediaBadge } from '#source/client/design-system/media-card';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { BadgeTone, MediaCard } from '#source/client/design-system/media-card';
import { isLockedDocument } from '#source/client/family/document-access';
import { documentPicture } from '#source/client/features/common/document-picture';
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
      onPress={() => pageAction('openDocument')(familyDocument.id)}
      part="document"
      thumbnail={documentPicture(familyDocument, props.height ?? USUAL_HEIGHT_IN_PIXELS)}
      title={familyDocument.title}
    />
  );
}

function badgesOf({ badge, familyDocument }: DocumentCardProps): ReadonlyArray<MediaBadge> {
  const clues =
    familyDocument.isClue === true ? [{ label: documentTexts.clue, tone: BadgeTone.WARNING }] : [];
  return badge == null ? clues : [...clues, { label: badge, tone: BadgeTone.PLAIN }];
}

type DocumentCardProps = {
  badge?: string | undefined;
  familyDocument: FamilyDocument;
  height?: number | undefined;
  note?: string | undefined;
};
