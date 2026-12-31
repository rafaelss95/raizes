import type { SearchedWords, Word } from '#source/client/search/found-words';
import { elementOf } from '#source/client/page/dom';
import { FoundPart } from '#source/client/search/document-hit';
import { foundWords, wordsOf } from '#source/client/search/found-words';

const CLOSEST_SELECTOR = '[data-closest]';
const MARKUP_PATTERN = /<[^>]*>|&\w+;/gu;
const SHARE_ABOVE = 0.3;
const textElements = [
  { element: 'document-original', part: FoundPart.TRANSCRIPTION },
  { element: 'document-today', part: FoundPart.TODAY },
  { element: 'document-modern', part: FoundPart.SUMMARY },
] as const;

export function markedMarkup(html: string, searched: SearchedWords): string {
  const { places, text } = plainText(html);
  const found = foundWords(wordsOf(text), searched);
  const [closest] = found?.closest ?? [];
  let marked = '';
  let place = 0;
  for (const span of (found?.every ?? []).toSorted((one, other) => one.start - other.start)) {
    for (const { end, start } of spansInMarkup(places, span)) {
      const attribute = span === closest ? ' data-closest' : '';
      marked += `${html.slice(place, start)}<mark class="found-word"${attribute}>${html.slice(start, end)}</mark>`;
      place = end;
    }
  }
  return `${marked}${html.slice(place)}`;
}

export function showFoundText(
  scroller: HTMLElement,
  searched: SearchedWords,
  part: FoundPart,
): void {
  for (const { element, part: shownPart } of textElements) {
    const container = elementOf(element, HTMLElement);
    container.innerHTML = markedMarkup(container.innerHTML, searched);
    if (shownPart !== part) {
      continue;
    }
    const target = container.querySelector(CLOSEST_SELECTOR) ?? container;
    const distance = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollBy({ top: distance - scroller.clientHeight * SHARE_ABOVE });
  }
}

function plainText(html: string): PlainText {
  const places: MarkupPlace[] = [];
  let text = '';
  let place = 0;
  const addText = (end: number): void => {
    places.push({ inMarkup: place, inText: text.length, length: end - place });
    text += html.slice(place, end);
  };
  for (const { 0: markup, index } of html.matchAll(MARKUP_PATTERN)) {
    addText(index);
    text += markup.startsWith('&') ? ' ' : '';
    place = index + markup.length;
  }
  addText(html.length);
  return { places, text };
}

function spansInMarkup(
  places: ReadonlyArray<MarkupPlace>,
  { end, start }: Word,
): ReadonlyArray<MarkupSpan> {
  return places.flatMap(({ inMarkup, inText, length }) => {
    const first = Math.max(start, inText);
    const last = Math.min(end, inText + length);
    return first < last
      ? [{ end: inMarkup + last - inText, start: inMarkup + first - inText }]
      : [];
  });
}

type MarkupPlace = { inMarkup: number; inText: number; length: number };

type MarkupSpan = { end: number; start: number };

type PlainText = { places: ReadonlyArray<MarkupPlace>; text: string };
