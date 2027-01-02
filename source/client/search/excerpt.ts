import type { FoundWords, Word } from '#source/client/search/found-words';
import { escapedHtml } from '#source/client/page/dom';

const ELLIPSIS = '…';
const LENGTH = 150;
const LENGTH_BEFORE = 45;
const SPACE_PATTERN = /\s+/gu;

export function excerptHtml(text: string, found: FoundWords): string {
  return piecesHtml(excerptPieces(text, found));
}

export function excerptPieces(
  text: string,
  { allWords, closest }: FoundWords,
): ReadonlyArray<TextPiece> {
  const first = closest.at(0)?.start ?? 0;
  const last = closest.at(-1)?.end ?? 0;
  const start = first <= LENGTH_BEFORE ? 0 : text.indexOf(' ', first - LENGTH_BEFORE) + 1;
  const wantedEnd = Math.max(last, start + LENGTH);
  const end =
    wantedEnd >= text.length ? text.length : Math.max(last, text.lastIndexOf(' ', wantedEnd));
  const shown = allWords.filter((word) => word.start >= start && word.end <= end);
  return [
    unmarkedPiece(start === 0 ? '' : ELLIPSIS),
    ...markedPieces(text, shown, { end, start }),
    unmarkedPiece(end === text.length ? '' : ELLIPSIS),
  ].filter((piece) => piece.text.length > 0);
}

export function markedPieces(
  text: string,
  words: ReadonlyArray<Word>,
  { end = text.length, start = 0 }: TextSpan = {},
): ReadonlyArray<TextPiece> {
  const pieces: TextPiece[] = [];
  let place = start;
  for (const word of words.toSorted((one, other) => one.start - other.start)) {
    pieces.push(unmarkedPiece(text.slice(place, word.start)), {
      isFound: true,
      text: spaced(text.slice(word.start, word.end)),
    });
    place = word.end;
  }
  return [...pieces, unmarkedPiece(text.slice(place, end))].filter(
    (piece) => piece.text.length > 0,
  );
}

export function piecesHtml(pieces: ReadonlyArray<TextPiece>): string {
  return pieces
    .map(({ isFound, text }) =>
      isFound ? `<mark class="found-word">${escapedHtml(text)}</mark>` : escapedHtml(text),
    )
    .join('');
}

function spaced(text: string): string {
  return text.replaceAll(SPACE_PATTERN, ' ');
}

function unmarkedPiece(text: string): TextPiece {
  return { isFound: false, text: spaced(text) };
}

export type TextPiece = { isFound: boolean; text: string };

type TextSpan = { end?: number; start?: number };
