import type { FoundWords, Word } from '#source/client/search/found-words';
import { escapedHtml } from '#source/client/page/dom';

const ELLIPSIS = '…';
const LENGTH = 150;
const LENGTH_BEFORE = 45;
const SPACE_PATTERN = /\s+/gu;

export function excerptHtml(text: string, { closest, allWords }: FoundWords): string {
  const first = closest.at(0)?.start ?? 0;
  const last = closest.at(-1)?.end ?? 0;
  const start = first <= LENGTH_BEFORE ? 0 : text.indexOf(' ', first - LENGTH_BEFORE) + 1;
  const wantedEnd = Math.max(last, start + LENGTH);
  const end =
    wantedEnd >= text.length ? text.length : Math.max(last, text.lastIndexOf(' ', wantedEnd));
  const shown = allWords.filter((word) => word.start >= start && word.end <= end);
  const html = markedHtml(text, shown, { end, start });
  return `${start === 0 ? '' : ELLIPSIS}${html}${end === text.length ? '' : ELLIPSIS}`;
}

export function markedHtml(
  text: string,
  words: ReadonlyArray<Word>,
  { end = text.length, start = 0 }: TextSpan = {},
): string {
  let html = '';
  let place = start;
  for (const word of words.toSorted((one, other) => one.start - other.start)) {
    html += `${plainHtml(text.slice(place, word.start))}<mark class="found-word">${plainHtml(text.slice(word.start, word.end))}</mark>`;
    place = word.end;
  }
  return `${html}${plainHtml(text.slice(place, end))}`;
}

function plainHtml(text: string): string {
  return escapedHtml(text.replaceAll(SPACE_PATTERN, ' '));
}

type TextSpan = { end?: number; start?: number };
