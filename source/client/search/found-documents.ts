import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { TextPiece } from '#source/client/search/excerpt';
import type { SearchedWords } from '#source/client/search/found-words';
import { isLockedDocument } from '#source/client/family/document-access';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { excerptPieces, markedPieces } from '#source/client/search/excerpt';
import { foundWords, wordsOf } from '#source/client/search/found-words';

const collator = new Intl.Collator('pt-BR', { numeric: true });

export function foundDocuments(searched: SearchedWords): ReadonlyArray<FoundDocument> {
  return shownDocuments()
    .flatMap((familyDocument) => {
      const hit = isLockedDocument(familyDocument) ? null : documentHit(familyDocument, searched);
      return hit == null ? [] : [{ familyDocument, hit }];
    })
    .toSorted((one, other) => collator.compare(one.familyDocument.year, other.familyDocument.year))
    .map(({ familyDocument, hit }) => ({
      excerptPieces: hitExcerpt(familyDocument.modernText, hit),
      familyDocument,
      titlePieces: foundTitle(familyDocument.title, searched),
    }));
}

function foundTitle(title: string, searched: SearchedWords): ReadonlyArray<TextPiece> {
  return markedPieces(title, foundWords(wordsOf(title), searched)?.allWords ?? []);
}

function hitExcerpt(
  modernText: string,
  { found, part, text }: DocumentHit,
): ReadonlyArray<TextPiece> {
  switch (part) {
    case FoundPart.SUMMARY:
      return excerptPieces(text, found);
    case FoundPart.TITLE:
      return excerptPieces(modernText, { allWords: [], closest: [] });
    case FoundPart.TODAY:
    case FoundPart.TRANSCRIPTION:
      return excerptPieces(text, found);
  }
}

export type FoundDocument = {
  excerptPieces: ReadonlyArray<TextPiece>;
  familyDocument: FamilyDocument;
  titlePieces: ReadonlyArray<TextPiece>;
};
