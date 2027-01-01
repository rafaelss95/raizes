import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import {
  bookItems,
  groupedItems,
  isItemMatch,
  ItemGrouping,
  ItemShortcut,
  shortcutIds,
} from '#source/client/scenes/book/book-items';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookPickerTexts } from '#source/client/texts/book-picker-texts';
import { bookFamily } from '#tests/support/book-family';

beforeEach(() => {
  setFamily(bookFamily);
});

function documentsOf(shortcut: ItemShortcut): ReadonlyArray<string> {
  return [...shortcutIds(BookPart.DOCUMENTS, shortcut, 'child')];
}

function found(query: string): ReadonlyArray<string> {
  const items = bookItems(BookPart.DOCUMENTS, 'child');
  return items.flatMap((item) => (isItemMatch(item, query) ? [item.id] : []));
}

function groupsBy(grouping: ItemGrouping): ReadonlyArray<readonly [string, number]> {
  const items = bookItems(BookPart.DOCUMENTS, 'child');
  return groupedItems(items, grouping, 'child').map(({ items: own, title }) => [title, own.length]);
}

test('groups the documents from the nearest generation to the other relatives', () => {
  expect(groupsBy(ItemGrouping.GENERATION)).toStrictEqual([
    ['Ana Clara', 1],
    ['Avós', 1],
    [bookPickerTexts.others, 1],
  ]);
});

test('groups the documents by branch in the order of the family', () => {
  expect(groupsBy(ItemGrouping.BRANCH)).toStrictEqual([
    ['Lago', 1],
    [bookPickerTexts.severalBranches, 1],
    [bookPickerTexts.others, 1],
  ]);
});

test('puts the kind with more documents first', () => {
  expect(groupsBy(ItemGrouping.KIND).map(([, count]) => count)).toStrictEqual([2, 1]);
});

test('finds an item by name, year, and kind, in any order and without accents', () => {
  expect(found('1999 inventario')).toStrictEqual(['inventory']);
  expect(found('helena')).toStrictEqual([]);
  expect(found('')).toHaveLength(3);
});

test('chooses the items of each shortcut', () => {
  expect(documentsOf(ItemShortcut.ALL)).toStrictEqual(['baptism', 'inventory', 'letter']);
  expect(documentsOf(ItemShortcut.NEAR)).toStrictEqual(['baptism', 'inventory']);
  expect(documentsOf(ItemShortcut.PROOF)).toStrictEqual(['baptism']);
  expect([...shortcutIds(BookPart.PEOPLE, ItemShortcut.DIRECT, 'child')].toSorted()).toStrictEqual([
    'child',
    'father',
    'grandfather',
    'grandmother',
    'mother',
  ]);
});
