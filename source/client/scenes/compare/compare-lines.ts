import type { Reading } from '#source/client/family/disagreements';
import type { PassageLines } from '#source/client/family/document-record';
import type { Box, DocumentLine, FamilyDocument } from '#source/client/family/family-types';
import { DisagreementKind } from '#source/client/family/disagreements';
import { joinedText } from '#source/client/scenes/documents/line-joins';
import { lineBounds } from '#source/client/scenes/documents/sheet-geometry';
import { tellsAge } from '#source/client/texts/age-words';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';
import { greatest, least } from '#source/domain/extremes';

const PERSON_PATTERN = /\[([^|\]]+)\|\w+\]/gu;

export function boxAround(lines: ReadonlyArray<MarkedLine>): Box | null {
  const bounds = lines.map(({ line }) => lineBounds(line.box));
  return bounds.length === 0
    ? null
    : [
        least(bounds.map(({ startX }) => startX)),
        least(bounds.map(({ startY }) => startY)),
        greatest(bounds.map(({ endX }) => endX)),
        greatest(bounds.map(({ endY }) => endY)),
      ];
}

export function linesOf({ passages }: FamilyDocument): ReadonlyArray<MarkedLine> {
  return passages.flatMap(({ lines, sheet }, passageIndex) =>
    lines.map((line, lineIndex) => ({ line, lineIndex, passageIndex, sheet })),
  );
}

export function markedLines(
  familyDocument: FamilyDocument,
  reading: Reading | null,
): ReadonlyArray<MarkedLine> {
  if (reading == null) {
    return [];
  }
  const all = linesOf(familyDocument);
  const lines = all.filter((line) => reading.places.some((place) => isInPlace(line, place)));
  const telling = tellingLines(all, lines, reading);
  const own = telling.length === 0 ? lines : telling;
  const [first] = own;
  return own.filter(({ sheet }) => sheet === first?.sheet);
}

export function plainText({ text }: DocumentLine, next?: DocumentLine): string {
  return joinedText(text.replaceAll(PERSON_PATTERN, '$1'), next);
}

function isInPlace(
  { lineIndex, passageIndex }: MarkedLine,
  { firstLine, lastLine, passage }: PassageLines,
): boolean {
  return passageIndex === passage && lineIndex >= firstLine && lineIndex <= lastLine;
}

function tellingLines(
  all: ReadonlyArray<MarkedLine>,
  lines: ReadonlyArray<MarkedLine>,
  { age, kind }: Reading,
): ReadonlyArray<MarkedLine> {
  switch (kind) {
    case DisagreementKind.BIRTH: {
      if (age == null) {
        return lines;
      }
      const exactLines = lines.filter(({ line }) => tellsAge(plainText(line), age));
      return exactLines.length === 0
        ? lines.filter(({ line }) => disagreementTexts.isAboutAge(line.text))
        : exactLines.flatMap((line) => withYears(all, line));
    }
    case DisagreementKind.BIRTHPLACE:
      return lines.filter(({ line }) => disagreementTexts.isAboutBirthplace(line.text));
    case DisagreementKind.DEATH:
      return lines;
  }
}

function withYears(all: ReadonlyArray<MarkedLine>, own: MarkedLine): ReadonlyArray<MarkedLine> {
  const next = all[all.indexOf(own) + 1];
  return next != null && disagreementTexts.goesOnWithYears(next.line.text) ? [own, next] : [own];
}

export type MarkedLine = {
  line: DocumentLine;
  lineIndex: number;
  passageIndex: number;
  sheet: number;
};
