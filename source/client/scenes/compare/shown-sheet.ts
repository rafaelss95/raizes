import type { Reading } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { MarkedLine } from '#source/client/scenes/compare/compare-lines';
import { linesOf, markedLines } from '#source/client/scenes/compare/compare-lines';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { compareTexts } from '#source/client/texts/compare-texts';

const waitTexts = {
  [PictureState.BROKEN]: compareTexts.failure,
  [PictureState.LOADING]: compareTexts.opening,
  [PictureState.READY]: null,
  [PictureState.WAITING]: compareTexts.chooseHint,
} satisfies Record<PictureState, string | null>;

export function readSheet(familyDocument: FamilyDocument, reading: Reading | null): ShownSheet {
  const marked = markedLines(familyDocument, reading);
  const [first] = marked.length === 0 ? linesOf(familyDocument) : marked;
  return { marked, sheetIndex: first?.sheet ?? 0 };
}

export function sheetOfLine(line: MarkedLine): ShownSheet {
  return { marked: [line], sheetIndex: line.sheet };
}

export function waitTextOf(picture: PictureState): string | null {
  return waitTexts[picture];
}

export type ShownSheet = { marked: ReadonlyArray<MarkedLine>; sheetIndex: number };
