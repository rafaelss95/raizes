import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { SearchedWords } from '#source/client/search/found-words';
import { TextPart } from '#source/client/family/document-text';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { searchedWords } from '#source/client/search/found-words';

const tabOfPart = {
  [FoundPart.SUMMARY]: TextPart.TRANSCRIPTION,
  [FoundPart.TITLE]: TextPart.TRANSCRIPTION,
  [FoundPart.TODAY]: TextPart.TODAY,
  [FoundPart.TRANSCRIPTION]: TextPart.TRANSCRIPTION,
} satisfies Record<FoundPart, TextPart>;

export function foundTab(part: FoundPart): TextPart {
  return tabOfPart[part];
}

export function readingStart(
  familyDocument: FamilyDocument,
  { isFromEnd, passageIndex, searchText }: WantedStart,
): ReadingStart {
  const { passages, sheets } = familyDocument;
  const searched = searchedWords(searchText);
  const hit = documentHit(familyDocument, searched);
  const firstPassage = passages[hit?.place?.passageIndex ?? passageIndex];
  const sheetIndex = isFromEnd ? sheets.length - 1 : (firstPassage?.sheet ?? 0);
  return { hit, isFromEnd, passageIndex, searched, sheetIndex };
}

export type ReadingStart = {
  hit: DocumentHit | null;
  isFromEnd: boolean;
  passageIndex: number;
  searched: SearchedWords;
  sheetIndex: number;
};

type WantedStart = { isFromEnd: boolean; passageIndex: number; searchText: string };
