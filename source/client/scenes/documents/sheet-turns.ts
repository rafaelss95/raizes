import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { DocumentReader } from '#source/client/scenes/documents/document-reader';
import type { TextTools } from '#source/client/scenes/documents/text-tools';
import { setPlaceOf } from '#source/client/scenes/documents/document-sets';

export function listenToTurns(turned: TurnedDocument, open: OpenSibling): void {
  const { nextSheet, previousSheet } = turned.elements;
  nextSheet.addEventListener('click', () => {
    turnSheet(turned, 1, open);
  });
  previousSheet.addEventListener('click', () => {
    turnSheet(turned, -1, open);
  });
}

function turnSheet({ reader, tools }: TurnedDocument, step: number, open: OpenSibling): void {
  const { familyDocument, shownSheetIndex } = reader;
  if (familyDocument == null) {
    return;
  }
  const wantedIndex = shownSheetIndex + step;
  const { nextId, previousId } = setPlaceOf(familyDocument);
  const siblingId = step > 0 ? nextId : previousId;
  tools.silence();
  if (wantedIndex >= 0 && wantedIndex < familyDocument.sheets.length) {
    reader.goToSheet(wantedIndex);
  } else if (siblingId != null) {
    open(siblingId, step < 0);
  }
}

type OpenSibling = (id: string, isFromEnd: boolean) => void;

type TurnedDocument = { elements: DocumentElements; reader: DocumentReader; tools: TextTools };
