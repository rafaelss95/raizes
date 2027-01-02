import type { PickedPart } from '#source/client/scenes/book/book-types';
import type { ChosenCount } from '#source/client/texts/book-picker-texts';
import { documentPageCount } from '#source/client/scenes/book/book-counts';
import { ItemGrouping, ItemShortcut, NEAR_GENERATION } from '#source/client/scenes/book/book-items';
import { BookPart } from '#source/client/scenes/book/book-types';
import {
  bookPickerTexts,
  chosenDocumentsText,
  chosenPeopleText,
  hintNear,
  untilText,
} from '#source/client/texts/book-picker-texts';
import { pageCountText } from '#source/client/texts/book-texts';
import { ancestorWords } from '#source/client/texts/generation-words';
import { viewCopy } from '#source/client/texts/view-texts';

export const groupingNames = {
  [ItemGrouping.BRANCH]: bookPickerTexts.branch,
  [ItemGrouping.GENERATION]: bookPickerTexts.generation,
  [ItemGrouping.KIND]: bookPickerTexts.kind,
} satisfies Record<ItemGrouping, string>;
export const partTexts = {
  [BookPart.DOCUMENTS]: {
    all: bookPickerTexts.allDocuments,
    chosenText: chosenDocumentsText,
    hintAll: bookPickerTexts.hintAllDocuments,
    search: bookPickerTexts.searchDocuments,
  },
  [BookPart.PEOPLE]: {
    all: bookPickerTexts.allPeople,
    chosenText: chosenPeopleText,
    hintAll: bookPickerTexts.hintAllPeople,
    search: bookPickerTexts.searchPeople,
  },
} satisfies Record<PickedPart, PartTexts>;

export function countText(
  part: PickedPart,
  ids: ReadonlyArray<string>,
  chosenHere: ReadonlySet<string>,
): string {
  const chosen = ids.filter((id) => chosenHere.has(id));
  return partTexts[part].chosenText({
    chosen: chosen.length,
    pageCount: documentPageCount(chosen),
    total: ids.length,
  });
}

export function shortcutCount(part: PickedPart, ids: ReadonlySet<string>): string {
  switch (part) {
    case BookPart.DOCUMENTS:
      return pageCountText(documentPageCount(ids));
    case BookPart.PEOPLE:
      return viewCopy.peopleCount(ids.size);
  }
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

export function shortcutName(part: PickedPart, shortcut: ItemShortcut): string {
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

function nearGeneration(): string {
  return ancestorWords(NEAR_GENERATION).plural.word;
}

type PartTexts = {
  all: string;
  chosenText: (count: ChosenCount) => string;
  hintAll: string;
  search: string;
};
