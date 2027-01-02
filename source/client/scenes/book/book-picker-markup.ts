import type { BookItem, ItemGroup } from '#source/client/scenes/book/book-items';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { iconShape } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';
import { partNames } from '#source/client/scenes/book/book-choices';
import { documentPageCount } from '#source/client/scenes/book/book-counts';
import {
  groupingsOf,
  ItemGrouping,
  ItemShortcut,
  NEAR_GENERATION,
  shortcutsOf,
} from '#source/client/scenes/book/book-items';
import { BookPart } from '#source/client/scenes/book/book-types';
import { thumbnailHtml } from '#source/client/scenes/documents/document-cards';
import {
  bookPickerTexts,
  groupBoxText,
  hintNear,
  untilText,
} from '#source/client/texts/book-picker-texts';
import { pageCountText } from '#source/client/texts/book-texts';
import { ancestorWords } from '#source/client/texts/generation-words';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

const BACK_HTML = `<svg aria-hidden="true" class="book-picker-icon" viewBox="0 0 24 24">${iconShape('back')}</svg>`;
const CHEVRON_HTML = `<svg aria-hidden="true" class="book-picker-icon picked-group-chevron" viewBox="0 0 24 24">${iconShape('forward')}</svg>`;
const PICKER_TITLE_ID = 'book-picker-title';
const THUMBNAIL_HEIGHT_IN_PIXELS = 44;
const groupingNames = {
  [ItemGrouping.BRANCH]: bookPickerTexts.branch,
  [ItemGrouping.GENERATION]: bookPickerTexts.generation,
  [ItemGrouping.KIND]: bookPickerTexts.kind,
} satisfies Record<ItemGrouping, string>;
const partTexts = {
  [BookPart.DOCUMENTS]: {
    all: bookPickerTexts.allDocuments,
    hintAll: bookPickerTexts.hintAllDocuments,
    search: bookPickerTexts.searchDocuments,
  },
  [BookPart.PEOPLE]: {
    all: bookPickerTexts.allPeople,
    hintAll: bookPickerTexts.hintAllPeople,
    search: bookPickerTexts.searchPeople,
  },
} satisfies Record<PickedPart, PartTexts>;

export function groupsHtml(
  groups: ReadonlyArray<ItemGroup>,
  isOpen: (group: ItemGroup) => boolean,
): string {
  return groups.length === 0
    ? emptyListHtml({
        drawing: EmptyDrawing.LENS,
        hint: bookPickerTexts.nothingFoundHint,
        title: bookPickerTexts.nothingFound,
      })
    : groups.map((group) => groupHtml(group, isOpen(group))).join('');
}

export function pickerHtml(part: PickedPart): string {
  const { back, done, grouping, shortcuts } = bookPickerTexts;
  const cards = shortcutsOf[part].map(
    (shortcut) =>
      `<button class="book-shortcut" data-shortcut="${shortcut}" type="button"><b>${shortcutName(part, shortcut)}</b><small class="book-shortcut-count" data-shortcut-count="${shortcut}"></small></button>`,
  );
  const groupings = groupingsOf[part].map(
    (each) =>
      `<button class="suggestion-tab" data-grouping="${each}" type="button">${groupingNames[each]}</button>`,
  );
  const { search } = partTexts[part];
  return `<div class="window-head"><button aria-label="${back}" class="suggestions-back" data-element="book-picker-back" type="button">${BACK_HTML}</button><h2 class="window-title" id="${PICKER_TITLE_ID}">${partNames[part]}</h2><p aria-live="polite" class="book-total" data-element="book-picker-total"></p></div><div class="book-picker-tools"><div aria-label="${shortcuts}" class="book-shortcuts" role="group">${cards.join('')}</div><p aria-live="polite" class="book-picker-hint" data-element="book-picker-hint"></p><input aria-label="${search}" autocomplete="off" class="start-search" data-element="book-picker-search" placeholder="${search}" type="search"/><div aria-label="${grouping}" class="suggestion-tabs" role="group">${groupings.join('')}</div></div><div class="book-picker-list" data-element="book-picker-list" data-scroll-area></div><div class="sheet-foot"><button class="button primary" data-element="book-picker-done" type="button">${done}</button></div>`;
}

export function shortcutHint(part: PickedPart, shortcut: ItemShortcut): string {
  const { hintDirectPeople, hintProof } = bookPickerTexts;
  switch (shortcut) {
    case ItemShortcut.ALL:
      return partTexts[part].hintAll;
    case ItemShortcut.DIRECT:
      return hintDirectPeople;
    case ItemShortcut.NEAR:
      return hintNear(nearGeneration());
    case ItemShortcut.PROOF:
      return hintProof;
  }
}

function groupHtml({ items, key, title }: ItemGroup, isOpen: boolean): string {
  const name = escapedHtml(title);
  const rows = isOpen ? items.map((item) => itemHtml(item)).join('') : '';
  return `<section class="picked-group" data-group="${escapedHtml(key)}"><div class="picked-group-head"><button aria-expanded="${String(isOpen)}" class="picked-group-name" data-open-group type="button">${CHEVRON_HTML}<span class="book-choice-text">${name}<small class="book-choice-count" data-group-count></small></span></button><label class="book-choice-hold field-label"><input aria-label="${escapedHtml(groupBoxText(title))}" class="book-choice-box" data-group-box type="checkbox"/></label></div><div class="picked-items">${rows}</div></section>`;
}

function itemHtml({ document: familyDocument, id, note, title }: BookItem): string {
  const picture =
    familyDocument == null ? '' : thumbnailHtml(familyDocument, THUMBNAIL_HEIGHT_IN_PIXELS);
  const pages = familyDocument == null ? 0 : documentPageCount([id]);
  const notes = [note, pages === 0 ? '' : pageCountText(pages)].filter(({ length }) => length > 0);
  return `<label class="field-label picked-item">${picture}<span class="book-choice-text">${escapedHtml(title)}<small class="book-choice-count">${escapedHtml(notes.join(', '))}</small></span><input class="book-choice-box" data-item="${id}" type="checkbox"/></label>`;
}

function nearGeneration(): string {
  return ancestorWords(NEAR_GENERATION).plural.word;
}

function shortcutName(part: PickedPart, shortcut: ItemShortcut): string {
  const { directPeople, proof } = bookPickerTexts;
  switch (shortcut) {
    case ItemShortcut.ALL:
      return partTexts[part].all;
    case ItemShortcut.DIRECT:
      return directPeople;
    case ItemShortcut.NEAR:
      return untilText(nearGeneration());
    case ItemShortcut.PROOF:
      return proof;
  }
}

type PartTexts = { all: string; hintAll: string; search: string };
