import type { Box, DocumentLine, FamilyDocument } from '#source/client/family/family-types';
import { DOUBT_PATTERN } from '#source/client/proposals/doubt-tokens';
import { greatest, least } from '#source/domain/extremes';

const JOINED_END_PATTERN = /[-~]$/u;
const LINE_SEPARATOR = ' ';
const MARK_PATTERN = /\[(?<name>[^|\]]+)\|(?<id>\w+)\]/gu;
const MATCHED_CHARACTER_PATTERN = /[\p{L}\p{N}?]/gu;

export function placeOf({ lines, pieces }: Reading, range: TextRange): PicturePlace | null {
  const touched = lineIndexesIn(pieces, range).flatMap((index) => lines[index] ?? []);
  const [first = null] = touched;
  if (first == null) {
    return null;
  }
  const sides = touched.flatMap((line) => (line.sheet === first.sheet ? [sidesOf(line)] : []));
  const box: Box = [
    least(sides.map(({ left }) => left)),
    least(sides.map(({ top }) => top)),
    greatest(sides.map(({ right }) => right)),
    greatest(sides.map(({ bottom }) => bottom)),
  ];
  return { box, sheet: first.sheet };
}

export function rangeOf({ text }: Reading, quote: string): TextRange | null {
  const wanted = matched(quote).text;
  const { places, text: whole } = matched(text);
  const index = wanted.length === 0 ? -1 : whole.indexOf(wanted);
  const start = places[index];
  const last = places[index + wanted.length - 1];
  return start == null || last == null ? null : { end: last + 1, start };
}

export function readingOf({ passages }: Pick<FamilyDocument, 'passages'>): Reading {
  const lines = passages.flatMap(({ lines: own, sheet }) =>
    own.map(({ box, text }) => ({ box, sheet, text })),
  );
  const pieces: ReadingPiece[] = [];
  let text = '';
  for (const [lineIndex, line] of lines.entries()) {
    const isLast = lineIndex === lines.length - 1;
    const isJoined = !isLast && JOINED_END_PATTERN.test(withoutMarks(line.text));
    const own = piecesOf(line.text);
    for (const [index, piece] of own.entries()) {
      const isEnd = index === own.length - 1;
      const shown = isEnd && isJoined ? piece.text.slice(0, -1) : piece.text;
      const start = text.length;
      text += shown;
      pieces.push({ ...piece, end: text.length, lineIndex, start, text: shown });
    }
    text += isLast || isJoined ? '' : LINE_SEPARATOR;
  }
  return { lines, pieces, text };
}

export function writtenLines({ pieces }: Reading): ReadonlyArray<WrittenLine> {
  const lines = [...Map.groupBy(pieces, ({ lineIndex }) => lineIndex)];
  return lines.flatMap(([lineIndex, own], index) => {
    const [first] = own;
    const last = own.at(-1);
    const [nextIndex = null, [next] = []] = lines[index + 1] ?? [];
    if (first == null || last == null) {
      return [];
    }
    const isApart = next != null && nextIndex === lineIndex + 1 && next.start !== last.end;
    const range = { end: last.end, start: first.start };
    return [{ pieces: own, range, space: isApart ? LINE_SEPARATOR : '' }];
  });
}

function doubtPieces(text: string, personId: string | null): ReadonlyArray<OwnPiece> {
  let start = 0;
  const pieces: OwnPiece[] = [];
  for (const match of text.matchAll(DOUBT_PATTERN)) {
    const [mark] = match;
    pieces.push(
      { doubtId: null, personId, text: text.slice(start, match.index) },
      { doubtId: match.groups?.id ?? null, personId, text: mark },
    );
    start = match.index + mark.length;
  }
  return [...pieces, { doubtId: null, personId, text: text.slice(start) }].filter(
    (piece) => piece.text.length > 0,
  );
}

function lineIndexesIn(pieces: Reading['pieces'], range: TextRange): ReadonlyArray<number> {
  const touched = pieces.filter(({ end, start }) => start < range.end && end > range.start);
  return [...new Set(touched.map(({ lineIndex }) => lineIndex))];
}

function matched(text: string): MatchedText {
  const places: number[] = [];
  let kept = '';
  for (const match of text.matchAll(MATCHED_CHARACTER_PATTERN)) {
    const [character] = match;
    kept += character;
    places.push(match.index);
  }
  return { places, text: kept };
}

function piecesOf(text: string): ReadonlyArray<OwnPiece> {
  let start = 0;
  const pieces: OwnPiece[] = [];
  for (const match of text.matchAll(MARK_PATTERN)) {
    const [mark] = match;
    const { id = null, name = '' } = match.groups ?? {};
    pieces.push(
      ...[doubtPieces(text.slice(start, match.index), null), doubtPieces(name, id)].flat(),
    );
    start = match.index + mark.length;
  }
  return [pieces, doubtPieces(text.slice(start), null)].flat();
}

function sidesOf({ box }: DocumentLine): LineSides {
  const [left, startTop, startBottom, right, endTop, endBottom] = box;
  return { bottom: Math.max(startBottom, endBottom), left, right, top: Math.min(startTop, endTop) };
}

function withoutMarks(text: string): string {
  return text.replaceAll(MARK_PATTERN, '$<name>');
}

type LineNumber = { lineIndex: number };

type LineSides = { bottom: number; left: number; right: number; top: number };

type MatchedText = { places: ReadonlyArray<number>; text: string };

type OwnPiece = { doubtId: string | null; personId: string | null; text: string };

export type PicturePlace = { box: Box; sheet: number };

export type Reading = {
  lines: ReadonlyArray<ReadingLine>;
  pieces: ReadonlyArray<ReadingPiece>;
  text: string;
};

type ReadingLine = DocumentLine & SheetNumber;

type ReadingPiece = LineNumber & OwnPiece & TextRange;

type SheetNumber = { sheet: number };

export type TextRange = { end: number; start: number };

type WrittenLine = { pieces: ReadonlyArray<ReadingPiece>; range: TextRange; space: string };
