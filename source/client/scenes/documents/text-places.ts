import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { FamilyDocument, SummaryLink, TextPlace } from '#source/client/family/family-types';
import type { LinePlace } from '#source/client/scenes/documents/reading-script';
import { escapedHtml } from '#source/client/page/dom';
import { isMarkedLine } from '#source/client/scenes/documents/place-mark';

const MARKED_CLASS = 'marked';
const PART_SEPARATOR = '.';
const PLACE_PATTERN = /(?<passage>\d+)\.(?<first>\d+)\.(?<last>\d+)/gu;
const PLACE_SEPARATOR = ' ';
const PLACED_SELECTOR = '[data-places]';

export function clearMarkedTexts(text: HTMLElement): void {
  for (const element of text.querySelectorAll(`.${MARKED_CLASS}`)) {
    element.classList.remove(MARKED_CLASS);
  }
}

export function markTexts(text: HTMLElement, elements: ReadonlyArray<Element>): void {
  clearMarkedTexts(text);
  for (const element of elements) {
    element.classList.add(MARKED_CLASS);
  }
}

export function personPassage({ ownerIds, passages }: FamilyDocument, personId: string): number {
  return ownerIds.length > 1 && ownerIds.includes(personId)
    ? passages.findIndex(({ lines }) => lines.some(({ text }) => text.includes(`|${personId}]`)))
    : -1;
}

export function placesAttribute(places: ReadonlyArray<TextPlace>): string {
  const written = places.map(({ firstLine, lastLine, passage }) =>
    [passage, firstLine, lastLine].join(PART_SEPARATOR),
  );
  return `data-places="${written.join(PLACE_SEPARATOR)}"`;
}

export function placesOf(elements: ReadonlyArray<HTMLElement>): ReadonlyArray<TextPlace> {
  return joinedPlaces(elements.flatMap(({ dataset }) => writtenPlaces(dataset.places)));
}

export function joinedPlaces(places: ReadonlyArray<TextPlace>): ReadonlyArray<TextPlace> {
  const byPassage = new Map<number, TextPlace>();
  for (const place of places) {
    const { firstLine, lastLine, passage } = place;
    const known = byPassage.get(passage) ?? place;
    byPassage.set(passage, {
      firstLine: Math.min(firstLine, known.firstLine),
      lastLine: Math.max(lastLine, known.lastLine),
      passage,
    });
  }
  return [...byPassage.values()];
}

export function pointTexts(text: HTMLElement, line: LinePlace | null): void {
  for (const element of placedElements(text)) {
    const isPointed =
      line != null &&
      isMarkedLine(writtenPlaces(element.dataset.places), line.passageIndex, line.lineIndex);
    element.classList.toggle('pointed', isPointed);
  }
}

export function selectedElements(text: HTMLElement): ReadonlyArray<HTMLElement> {
  const selection = document.getSelection();
  if (selection == null || selection.isCollapsed || !text.contains(selection.anchorNode)) {
    return [];
  }
  const range = selection.getRangeAt(0);
  return placedElements(text).filter((element) => range.intersectsNode(element));
}

export function sentenceHtml(sentence: string, places: ReadonlyArray<TextPlace>): string {
  const place = places.length === 0 ? '' : ` ${placesAttribute(places)}`;
  return `<span class="text-sentence"${place}>${escapedHtml(sentence)}</span>`;
}

export function summaryPlaces(
  sentence: string,
  links: ReadonlyArray<SummaryLink>,
): ReadonlyArray<TextPlace> {
  return links.filter(({ text }) => sentence.includes(text) || text.includes(sentence.trim()));
}

function placedElements(text: HTMLElement): ReadonlyArray<HTMLElement> {
  return [...text.querySelectorAll<HTMLElement>(PLACED_SELECTOR)];
}

function writtenPlaces(text = ''): ReadonlyArray<TextPlace> {
  return [...text.matchAll(PLACE_PATTERN)].map(({ groups }) => ({
    firstLine: numberFrom(groups?.first),
    lastLine: numberFrom(groups?.last),
    passage: numberFrom(groups?.passage),
  }));
}
