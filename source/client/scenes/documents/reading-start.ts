import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { DocumentReader } from '#source/client/scenes/documents/document-reader';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { SearchedWords } from '#source/client/search/found-words';
import { TextPart } from '#source/client/family/document-text';
import { showFoundText } from '#source/client/scenes/documents/found-text';
import { chooseTextTab } from '#source/client/scenes/documents/text-tabs';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { searchedWords } from '#source/client/search/found-words';
import { documentTexts } from '#source/client/texts/documents-texts';

const tabOfPart = {
  [FoundPart.SUMMARY]: TextPart.TRANSCRIPTION,
  [FoundPart.TITLE]: TextPart.TRANSCRIPTION,
  [FoundPart.TODAY]: TextPart.TODAY,
  [FoundPart.TRANSCRIPTION]: TextPart.TRANSCRIPTION,
} satisfies Record<FoundPart, TextPart>;

export function goToStart(opened: OpenedReader, start: ReadingStart): void {
  const { hit, isFromEnd, passageIndex, searched, sheetIndex } = start;
  const { reader } = opened;
  if (isFromEnd) {
    reader.goToSheet(sheetIndex);
  } else if (hit != null) {
    showHit(opened, hit, searched);
  } else if (passageIndex > 0) {
    reader.goToPassage(passageIndex);
  }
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

function showHit(
  { elements, reader }: OpenedReader,
  { part, place }: DocumentHit,
  searched: SearchedWords,
): void {
  const { skip, text, viewer } = elements;
  viewer.classList.add('finished');
  Object.assign(skip, { textContent: documentTexts.readAgain });
  if (place == null) {
    reader.skip();
  } else {
    const { lineIndex, passageIndex } = place;
    reader.showPlaces([{ firstLine: lineIndex, lastLine: lineIndex, passage: passageIndex }]);
  }
  chooseTextTab(tabOfPart[part]);
  showFoundText(text, searched, part);
}

type OpenedReader = { elements: DocumentElements; reader: DocumentReader };

type ReadingStart = {
  hit: DocumentHit | null;
  isFromEnd: boolean;
  passageIndex: number;
  searched: SearchedWords;
  sheetIndex: number;
};

type WantedStart = { isFromEnd: boolean; passageIndex: number; searchText: string };
