import type { ReactNode } from 'react';
import type { FoundItem } from '#source/client/archive/found-sections';
import type { FamilyDocument, IndexRecord } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { CardGrid } from '#source/client/design-system/card-grid';
import { MarkedText } from '#source/client/design-system/marked-text';
import { MediaLink } from '#source/client/design-system/media-card';
import { newDocuments } from '#source/client/family/new-items';
import { DocumentCard } from '#source/client/features/common/document-card';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { sheetCount } from '#source/client/scenes/documents/document-sets';
import { excerptPieces } from '#source/client/search/excerpt';
import { archiveTexts, documentCountText, titleParts } from '#source/client/texts/archive-texts';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';

const SHOWN_EXCERPT_COUNT = 3;

export function ArchiveItemCard({
  found: { hits, item },
  searchText,
}: ArchiveItemCardProps): ReactNode {
  const { documents, main } = item;
  const [first] = documents;
  return (
    <CardGrid.Item
      excerpts={hits
        .slice(0, SHOWN_EXCERPT_COUNT)
        .map(({ hit, id }) => ({
          content: <MarkedText pieces={excerptPieces(hit.text, hit.found)} />,
          key: id,
          onPress: () => pageAction('openDocument')(id, { searchText }),
        }))}
    >
      {first == null ? (
        <RecordCard record={main} />
      ) : (
        <SetCard documents={documents} first={first} searchText={searchText} />
      )}
    </CardGrid.Item>
  );
}

function RecordCard({ record }: RecordCardProps): ReactNode {
  return (
    <MediaLink
      address={record.address}
      notes={[ownerAndYear(record), archiveTexts.recordNote]}
      part="record"
      title={record.title}
    />
  );
}

function SetCard({ documents, first, searchText }: SetCardProps): ReactNode {
  const count = sheetCount(documents);
  const isNew = documents.some(({ id }) => newDocuments.has(id));
  return (
    <DocumentCard
      badge={isNew ? newcomerTexts.badge : undefined}
      familyDocument={first}
      note={[ownerAndYear(first), count > 1 ? documentCountText(count) : []].flat().join(', ')}
      searchText={searchText}
      title={documents.length === 1 ? first.title : titleParts(first.title).stem}
    />
  );
}

type ArchiveItemCardProps = { found: FoundItem; searchText: string };

type RecordCardProps = { record: IndexRecord };

type SetCardProps = {
  documents: ReadonlyArray<FamilyDocument>;
  first: FamilyDocument;
  searchText: string;
};
