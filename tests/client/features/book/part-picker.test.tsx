import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { ItemShortcut } from '#source/client/scenes/book/book-items';
import { chosenIds, chosenShortcut } from '#source/client/scenes/book/book-selection';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookPickerTexts, groupBoxText } from '#source/client/texts/book-picker-texts';
import { bookTexts } from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { closeBook, openBook, press } from '#tests/client/support/opened-book';
import { settled } from '#tests/client/windows/screen-page';
import { bookFamily, inventory } from '#tests/support/book-family';

const DOCUMENTS_ROW = new RegExp(`^${bookTexts.documents}`, 'u');

function groupBox(): HTMLElement {
  const name = new RegExp(`^${groupBoxText(inventory.kind)}`, 'u');
  return screen.getByRole('checkbox', { name });
}

function itemTitles(): ReadonlyArray<string | null> {
  return screen.queryAllByTestId('picked-item').map(({ textContent }) => textContent);
}

function openDocuments(): Promise<void> {
  return openBook({ family: bookFamily, value: BookPart.DOCUMENTS });
}

function search(text: string): void {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: text } });
}

afterEach(closeBook);

test('opens over the book and goes back to the row', async () => {
  await openBook({ family: bookFamily });
  await press(DOCUMENTS_ROW);
  expect(openWindows().get(WindowName.BOOK)).toBe(BookPart.DOCUMENTS);
  expect(screen.getByRole('group', { name: bookTexts.documents })).toBeVisible();
  expect(screen.getByRole('button', { name: bookPickerTexts.back })).toHaveFocus();
  expect(screen.getByTestId('window-body')).toHaveAttribute('inert');
  await settled(() => {
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });
  expect(screen.queryByTestId('cover-panel')).toBeNull();
  expect(screen.getByTestId('window-body')).not.toHaveAttribute('inert');
  expect(screen.getByRole('dialog', { name: pageCopy.book })).toBeVisible();
  expect(screen.getByRole('button', { name: DOCUMENTS_ROW })).toHaveFocus();
});

test('uses a shortcut and then everything', async () => {
  await openDocuments();
  await press(new RegExp(`^${bookPickerTexts.proof}`, 'u'));
  expect(chosenShortcut(BookPart.DOCUMENTS)).toBe(ItemShortcut.PROOF);
  expect(screen.getByTestId('panel-hint')).toHaveTextContent(bookPickerTexts.hintProof);
  await press(bookPickerTexts.done);
  await press(bookPickerTexts.everything);
  expect(chosenShortcut(BookPart.DOCUMENTS)).toBe(ItemShortcut.ALL);
});

test('shows a partly chosen group in its box', async () => {
  await openDocuments();
  await press(bookPickerTexts.kind);
  const name = new RegExp(`^${inventory.kind}`, 'u');
  await press(name);
  expect(itemTitles()).toHaveLength(['letter', 'inventory'].length);
  const [letter] = screen.getAllByTestId('picked-item');
  expect.assert(letter != null);
  fireEvent.click(within(letter).getByRole('checkbox'));
  expect(groupBox()).toBePartiallyChecked();
  expect(chosenIds(BookPart.DOCUMENTS)).toStrictEqual(new Set(['baptism', inventory.id]));
  fireEvent.click(groupBox());
  expect(groupBox()).toBeChecked();
  fireEvent.click(groupBox());
  expect([...chosenIds(BookPart.DOCUMENTS)]).toStrictEqual(['baptism']);
  await press(name);
  expect(itemTitles()).toHaveLength(0);
});

test('closes the groups when they are formed another way', async () => {
  await openDocuments();
  await press(bookPickerTexts.kind);
  await press(new RegExp(`^${inventory.kind}`, 'u'));
  await press(bookPickerTexts.branch);
  expect(itemTitles()).toHaveLength(0);
});

test('opens the groups of a search and says when nothing is found', async () => {
  await openDocuments();
  search('fabio');
  expect(itemTitles()).toHaveLength(1);
  search('nobody');
  expect(itemTitles()).toHaveLength(0);
  expect(screen.getByTestId('empty')).toHaveTextContent(bookPickerTexts.nothingFound);
});

test('chooses people with the same controls', async () => {
  await openBook({ family: bookFamily, value: BookPart.PEOPLE });
  await press(new RegExp(`^${bookPickerTexts.directPeople}`, 'u'));
  expect(screen.getByTestId('panel-hint')).not.toHaveTextContent(bookPickerTexts.hintAllPeople);
  search('gil');
  expect(itemTitles()).toHaveLength(1);
  await press(/^Até/u);
  await waitFor(() => expect(chosenShortcut(BookPart.PEOPLE)).toBe(ItemShortcut.NEAR));
});
