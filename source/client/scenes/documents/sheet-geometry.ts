import type { Box, DocumentLine, DocumentSheet } from '#source/client/family/family-types';
import { MissingSheetError } from '#source/errors/missing-sheet-error';

export function boxOnSheet(sheet: DocumentSheet, [startX, startY, endX, endY]: Box): Box {
  return [onSheet(sheet, startX), startY, onSheet(sheet, endX), endY];
}

export function lineEdgesAt(
  [startX, startTop, startBottom, endX, endTop, endBottom]: LineBox,
  x: number,
): LineEdges {
  const progress = (x - startX) / (endX - startX);
  return {
    bottom: startBottom + (endBottom - startBottom) * progress,
    top: startTop + (endTop - startTop) * progress,
  };
}

export function onSheet({ offset }: DocumentSheet, x: number): number {
  return x + offset;
}

export function sheetAt(sheets: ReadonlyArray<DocumentSheet>, index: number): DocumentSheet {
  const sheet = sheets[index];
  if (sheet == null) {
    throw new MissingSheetError('The document has no sheet with this number');
  }
  return sheet;
}

export type LineBox = DocumentLine['box'];

export type LineEdges = { bottom: number; top: number };
