import type { SearchedWords } from '#source/client/search/found-words';
import { elementOf } from '#source/client/page/dom';
import { plainText, spansInMarkup } from '#source/client/page/markup-text';
import { FoundPart } from '#source/client/search/document-hit';
import { foundWords, wordsOf } from '#source/client/search/found-words';

const CLOSEST_SELECTOR = '[data-closest]';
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
  for (const span of (found?.allWords ?? []).toSorted((one, other) => one.start - other.start)) {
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
