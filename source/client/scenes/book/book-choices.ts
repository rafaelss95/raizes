import type { PickedPart } from '#source/client/scenes/book/book-types';
import { viewState } from '#source/client/app/view-state';
import { elementOf } from '#source/client/page/dom';
import { countPages, totalPages } from '#source/client/scenes/book/book-counts';
import { bookItems } from '#source/client/scenes/book/book-items';
import {
  ChosenShare,
  fixedParts,
  isEverythingChosen,
  keptIds,
  shareOf,
} from '#source/client/scenes/book/book-selection';
import { bookOrder, BookPart, bookPartOf, isPicked } from '#source/client/scenes/book/book-types';
import { bookPickerTexts, chosenOfText } from '#source/client/texts/book-picker-texts';
import { bookTexts, pageCountText } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

export const partNames = {
  [BookPart.DOCUMENTS]: bookTexts.documents,
  [BookPart.INDEX]: bookTexts.index,
  [BookPart.PEOPLE]: bookTexts.people,
  [BookPart.STORIES]: storiesTexts.title,
  [BookPart.TREE]: bookTexts.tree,
} satisfies Record<BookPart, string>;
const LOCK_HTML =
  '<svg aria-hidden="true" class="book-choice-lock-icon" viewBox="0 0 24 24"><rect height="10" rx="2.5" width="14" x="5" y="11"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';

export function choicesHtml(): string {
  const rows = bookOrder.map((part) => rowHtml(part));
  return `<div class="book-desk" data-element="book-desk"></div><div class="book-rows">${rows.join('')}<div class="book-foot-line"><p aria-live="polite" class="book-note" data-element="book-note"></p><button class="book-everything" data-element="book-everything" hidden type="button">${bookPickerTexts.everything}</button></div></div><div class="page-tiles" data-element="page-tiles"></div>`;
}

export function showChosen(): void {
  for (const box of choiceBoxes()) {
    const share = shareOf(partOf(box));
    box.checked = share === ChosenShare.ALL;
    box.indeterminate = share === ChosenShare.SOME;
  }
  elementOf('book-everything', HTMLElement).hidden = isEverythingChosen();
  for (const part of bookOrder) {
    const count = countPages(part);
    const text = count == null ? '' : pageCountText(count, shareOf(part) !== ChosenShare.NONE);
    elementOf(`book-row-${part}`, HTMLElement).dataset.share = shareOf(part);
    const kept = isPicked(part) ? keptText(part) : '';
    elementOf(`book-count-${part}`, HTMLElement).textContent = [text, kept]
      .filter(({ length }) => length > 0)
      .join(', ');
  }
  showTotal();
}

export function showTotal(): void {
  const total = totalPages();
  const text = total == null ? bookTexts.counting : pageCountText(total);
  for (const name of ['book-total', 'book-picker-total']) {
    elementOf(name, HTMLElement).textContent = text;
  }
}

function choiceBoxes(): ReadonlyArray<HTMLInputElement> {
  const boxes = elementOf('book-choices', HTMLElement).querySelectorAll<HTMLInputElement>('input');
  return [...boxes];
}

function keptText(part: PickedPart): string {
  const isPartial = shareOf(part) === ChosenShare.SOME;
  const { length } = bookItems(part, viewState.rootId);
  return isPartial ? chosenOfText(keptIds(part).size, length) : '';
}

function partOf({ value }: HTMLInputElement): BookPart {
  return bookPartOf(value) ?? BookPart.TREE;
}

function rowHtml(part: BookPart): string {
  const name = partNames[part];
  const text = `<span class="book-choice-text">${name}<small class="book-choice-count" data-element="book-count-${part}"></small></span>`;
  const slot = `<i class="book-slot" data-element="book-slot-${part}"></i>`;
  if (fixedParts.has(part)) {
    return `<div class="book-choice" data-element="book-row-${part}">${text}${slot}<em class="book-choice-lock">${LOCK_HTML}${bookTexts.alwaysEnters}</em></div>`;
  }
  const box = `<input aria-label="${name}" class="book-choice-box" type="checkbox" value="${part}"/>`;
  return isPicked(part)
    ? `<div class="book-choice" data-element="book-row-${part}"><button class="book-choice-open" data-pick="${part}" type="button">${text}<span class="book-choice-more">${slot}<span class="book-choice-pill">${bookPickerTexts.choose}</span></span></button><label class="book-choice-hold field-label">${box}</label></div>`
    : `<label class="book-choice field-label" data-element="book-row-${part}">${text}${slot}${box}</label>`;
}
