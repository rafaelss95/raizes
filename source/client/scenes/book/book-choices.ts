import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { elementOf } from '#source/client/page/dom';
import { partCounts } from '#source/client/scenes/book-preview/book-count';
import { bookOrder, BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts, pageCountText } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

const partNames = {
  [BookPart.DOCUMENTS]: bookTexts.documents,
  [BookPart.INDEX]: bookTexts.index,
  [BookPart.PEOPLE]: bookTexts.people,
  [BookPart.STORIES]: storiesTexts.title,
  [BookPart.TREE]: bookTexts.tree,
} satisfies Record<BookPart, string>;
const fixedParts: ReadonlySet<BookPart> = new Set([BookPart.TREE]);
const counts = new Map<BookPart, number>();
const LOCK_HTML =
  '<svg aria-hidden="true" class="book-choice-lock-icon" viewBox="0 0 24 24"><rect height="10" rx="2.5" width="14" x="5" y="11"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';

export function choicesHtml(): string {
  const rows = bookOrder.map((part) => {
    const text = `<span class="book-choice-text">${partNames[part]}<small class="book-choice-count" data-element="book-count-${part}"></small></span>`;
    const slot = `<i class="book-slot" data-element="book-slot-${part}"></i>`;
    if (fixedParts.has(part)) {
      return `<div class="book-choice">${text}${slot}<em class="book-choice-lock">${LOCK_HTML}${bookTexts.alwaysEnters}</em></div>`;
    }
    return `<label class="book-choice">${text}${slot}<input class="book-choice-box" type="checkbox" checked value="${part}"/></label>`;
  });
  return `<div class="book-desk" data-element="book-desk"></div><div class="book-rows">${rows.join('')}<p aria-live="polite" class="book-note" data-element="book-note"></p></div><div class="page-tiles" data-element="page-tiles"></div>`;
}

export function chosenParts(): ReadonlySet<BookPart> {
  const boxes = elementOf('book-choices', HTMLElement).querySelectorAll<HTMLInputElement>('input');
  const chosen = new Set([...boxes].flatMap(({ checked, value }) => (checked ? [value] : [])));
  return new Set(bookOrder.filter((part) => fixedParts.has(part) || chosen.has(part)));
}

export function forgetCounts(): void {
  counts.clear();
  elementOf('book-total', HTMLElement).textContent = '';
}

export function showCounts(book: SampledBook | null = null): void {
  for (const [part, count] of book == null ? [] : partCounts(book)) {
    counts.set(part, count);
  }
  if (counts.size === 0) {
    return;
  }
  const parts = chosenParts();
  let total = 0;
  for (const part of bookOrder) {
    const count = counts.get(part) ?? 0;
    const isInside = parts.has(part);
    total += isInside ? count : 0;
    elementOf(`book-count-${part}`, HTMLElement).textContent = pageCountText(count, isInside);
  }
  elementOf('book-total', HTMLElement).textContent = pageCountText(total);
}
