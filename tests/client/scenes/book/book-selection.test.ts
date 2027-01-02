import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { ChosenShare } from '#source/client/design-system/chosen-share';
import { setFamily } from '#source/client/family/family-store';
import { ItemShortcut } from '#source/client/scenes/book/book-items';
import {
  chooseEverything,
  chooseItems,
  choosePart,
  chosenIds,
  chosenParts,
  chosenShortcut,
  isEverythingChosen,
  restoreSelection,
  shareOf,
  turnItems,
} from '#source/client/scenes/book/book-selection';
import { BookPart } from '#source/client/scenes/book/book-types';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { baptism, bookFamily } from '#tests/support/book-family';

const { DOCUMENTS, INDEX, STORIES, TREE } = BookPart;

function restore(stored = ''): void {
  openWholePage({ family: bookFamily, stored: { [StorageKey.BOOK]: stored } });
  restoreSelection();
}

test('starts with the tree and the stories, and remembers a book with everything', () => {
  restore();
  expect([...chosenParts()]).toStrictEqual([TREE, STORIES]);
  expect(isEverythingChosen()).toBe(false);
  chooseEverything();
  restoreSelection();
  expect(isEverythingChosen()).toBe(true);
});

test('brings everything back after a smaller choice', () => {
  restore();
  chooseEverything();
  chooseItems(DOCUMENTS, new Set(['baptism']));
  expect(shareOf(DOCUMENTS)).toBe(ChosenShare.SOME);
  chooseEverything();
  expect(isEverythingChosen()).toBe(true);
});

test('remembers the items left out, so a new document enters', () => {
  restore();
  chooseItems(DOCUMENTS, new Set(['baptism', 'letter']));
  restoreSelection();
  expect([...chosenIds(DOCUMENTS)]).toStrictEqual(['baptism', 'letter']);
  setFamily({ ...bookFamily, documents: [...bookFamily.documents, { ...baptism, id: 'new' }] });
  expect([...chosenIds(DOCUMENTS)]).toStrictEqual(['baptism', 'letter', 'new']);
});

test('remembers a shortcut by its name', () => {
  restore();
  chooseItems(DOCUMENTS, new Set(['baptism', 'inventory']));
  expect(storedText(StorageKey.BOOK)).toContain(`"${ItemShortcut.NEAR}"`);
  restoreSelection();
  expect(chosenShortcut(DOCUMENTS)).toBe(ItemShortcut.NEAR);
});

test('brings back the earlier items of a part that left and returned', () => {
  restore();
  chooseItems(DOCUMENTS, new Set(['letter']));
  choosePart(DOCUMENTS, false);
  expect(shareOf(DOCUMENTS)).toBe(ChosenShare.NONE);
  expect(chosenParts().has(DOCUMENTS)).toBe(false);
  choosePart(DOCUMENTS, true);
  expect([...chosenIds(DOCUMENTS)]).toStrictEqual(['letter']);
});

test('takes a part without items out of the book', () => {
  restore();
  chooseItems(DOCUMENTS, new Set());
  expect(shareOf(DOCUMENTS)).toBe(ChosenShare.NONE);
  choosePart(DOCUMENTS, true);
  expect(shareOf(DOCUMENTS)).toBe(ChosenShare.ALL);
});

test('adds the missing items of a group first and takes the whole group out next', () => {
  restore();
  chooseItems(DOCUMENTS, new Set(['baptism', 'letter']));
  turnItems(DOCUMENTS, ['inventory', 'letter']);
  expect(chosenIds(DOCUMENTS)).toStrictEqual(new Set(['baptism', 'inventory', 'letter']));
  turnItems(DOCUMENTS, ['inventory', 'letter']);
  expect([...chosenIds(DOCUMENTS)]).toStrictEqual(['baptism']);
});

test('ignores a stored choice that it does not know', () => {
  restore(JSON.stringify({ documents: 'other', leftOut: [TREE, INDEX, 7], people: 3 }));
  expect(shareOf(TREE)).toBe(ChosenShare.ALL);
  expect(shareOf(INDEX)).toBe(ChosenShare.NONE);
  expect(shareOf(DOCUMENTS)).toBe(ChosenShare.ALL);
  restore('not json');
  expect([...chosenParts()]).toStrictEqual([TREE, STORIES]);
});
