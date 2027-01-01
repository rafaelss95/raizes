import { expect, test, vi } from 'vitest';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { pageAction } from '#source/client/app/page-actions';
import { ItemGrouping, ItemShortcut } from '#source/client/scenes/book/book-items';
import {
  ChosenShare,
  chosenIds,
  chosenShortcut,
  shareOf,
} from '#source/client/scenes/book/book-selection';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookPickerTexts } from '#source/client/texts/book-picker-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { bookFamily, inventory } from '#tests/support/book-family';
import { everythingStored } from '#tests/support/stored-book';

function openPicker(part: BookPart = BookPart.DOCUMENTS): void {
  openWholePage({ family: bookFamily, stored: everythingStored });
  vi.stubGlobal('setTimeout', () => 0);
  pageAction('openBook')();
  press({ data: { pick: part } });
}

function groupBoxOf(group: string): FakeElement {
  return controlLike({ data: { groupBox: anyValue }, inside: groupMark(group) });
}

function groupMark(group: string): ElementLook {
  return { data: { group } };
}

function items(): ReadonlyArray<string | undefined> {
  return controlsLike({ data: { item: anyValue } }).map(({ dataset }) => dataset.item);
}

function search(text: string): void {
  Object.assign(controlOf('book-picker-search'), { value: text });
  controlOf('book-picker-search').fire('input');
}

test('opens over the book and goes back to the row', () => {
  openPicker();
  expect(controlOf('book-picker').hidden).toBe(false);
  expect(controlOf('book-body').hasAttribute('inert')).toBe(true);
  pressPageKey('Escape');
  expect(controlOf('book-picker').hidden).toBe(true);
  expect(controlOf('book-body').hasAttribute('inert')).toBe(false);
  expect(controlOf('book-modal').hidden).toBe(false);
});

test('opens from the address', () => {
  openWholePage({ family: bookFamily, search: '?book=documents' });
  expect(controlOf('book-picker').hidden).toBe(false);
});

test('uses a shortcut', () => {
  openPicker();
  press({ data: { shortcut: ItemShortcut.NEAR } });
  expect(chosenShortcut(BookPart.DOCUMENTS)).toBe(ItemShortcut.NEAR);
  expect(controlLike({ data: { shortcut: ItemShortcut.NEAR } }).getAttribute('aria-pressed')).toBe(
    'true',
  );
  controlOf('book-picker-done').click();
  expect(controlOf('book-everything').hidden).toBe(false);
  controlOf('book-everything').click();
  expect(shareOf(BookPart.DOCUMENTS)).toBe(ChosenShare.ALL);
});

test('shows a partly chosen group in its box', () => {
  openPicker();
  press({ data: { grouping: ItemGrouping.KIND } });
  press({ data: { openGroup: anyValue } });
  expect(items()).toStrictEqual(['letter', 'inventory']);
  controlLike({ data: { item: 'letter' } }).fire('change');
  expect(groupBoxOf(inventory.kind)).toMatchObject({ checked: false, indeterminate: true });
  groupBoxOf(inventory.kind).fire('change');
  expect(groupBoxOf(inventory.kind)).toMatchObject({ checked: true, indeterminate: false });
  groupBoxOf(inventory.kind).fire('change');
  expect([...chosenIds(BookPart.DOCUMENTS)]).toStrictEqual(['baptism']);
  press({ data: { openGroup: anyValue } });
  expect(items()).toStrictEqual([]);
});

test('opens the groups of a search and says when nothing is found', () => {
  openPicker();
  search('fabio');
  expect(items()).toStrictEqual(['letter']);
  search('nobody');
  expect(items()).toStrictEqual([]);
  expect(
    controlOf('book-picker-list')
      .allMatches('strong, h3, p, b')
      .map(({ textContent }) => textContent),
  ).toContain(bookPickerTexts.nothingFound);
});

test('chooses people with the same controls', () => {
  openPicker(BookPart.PEOPLE);
  press({ data: { shortcut: ItemShortcut.DIRECT } });
  expect(chosenIds(BookPart.PEOPLE).size).toBe(5);
  search('gil');
  expect(items()).toStrictEqual(['grandfather']);
});
