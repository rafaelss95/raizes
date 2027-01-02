import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { findPerson } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import {
  confirmOpenForms,
  startDiscardConfirmation,
} from '#source/client/windows/discard-confirmation';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { showTreeScreen } from '#tests/client/tree-changes/fakes/tree-screen';
import { answered } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { familyOfLines, probableParents } from '#tests/support/unlinked-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const EVERYONE_ABOVE = 4;
const REASON = 'Outro batismo';

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(async () => {
  await answered(() => closeWindow(WindowName.HISTORY));
  await leave();
});

async function leave(): Promise<void> {
  await answered(() => closeWindow(WindowName.UNLINK));
  await pressElement('confirm-discard');
}

async function open(personId: string, email = ADMINISTRATOR_EMAIL): Promise<MemoryStore> {
  const store = memoryStore();
  showTreeScreen(email, store);
  const lines = {
    child: ['father', 'mother'],
    father: ['old-father', 'old-mother'],
    side: ['old-father', 'other'],
  };
  const built = familyOfLines(lines, { father: probableParents, side: probableParents });
  setBuiltFamily(built, { entries: [] });
  startDiscardConfirmation();
  await answered(startHistory);
  await answered(startUnlink);
  await answered(() => pageAction('openUnlink')(personId));
  return store;
}

function outcome(): HTMLElement {
  return screen.getByTestId('outcome');
}

async function press(name: string): Promise<void> {
  await answered(() => screen.getByRole('button', { name }).click());
}

async function pressElement(name: string): Promise<void> {
  await answered(() => elementOf(name, HTMLElement).click());
}

function reasonField(): HTMLElement {
  return screen.getByRole('textbox', { name: unlinkTexts.reason });
}

async function send(reason: string): Promise<void> {
  fireEvent.change(reasonField(), { target: { value: reason } });
  await press(unlinkTexts.remove);
}

test('shows who leaves before anything changes, for each choice', async () => {
  await open('father');
  expect(outcome()).toHaveTextContent(unlinkTexts.leave(EVERYONE_ABOVE));
  expect(outcome()).toHaveTextContent('Name of old-father');
  await openList(screen.getByRole('combobox', { name: unlinkTexts.which }));
  await answered(() => pressOption(new RegExp(unlinkTexts.mother, 'u')));
  expect(outcome()).toHaveTextContent(unlinkTexts.leave(1));
  expect(outcome()).not.toHaveTextContent('Name of old-father');
  expect(findPerson('old-mother')).not.toBeNull();
});

test('asks for the reason, takes the people out, and brings them back from the history', async () => {
  await open('father');
  await send(' ');
  expect(screen.getByTestId('status')).toHaveTextContent(unlinkTexts.reasonMissing);
  expect(reasonField()).toHaveFocus();
  await send(REASON);
  expect(findPerson('old-father')).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('father');
  await answered(() => pageAction('openHistory')());
  const element = screen.getByRole('dialog', { name: pageCopy.treeHistory });
  expect(element).toHaveTextContent(REASON);
  expect(element).toHaveTextContent('Name of old-father e Name of old-mother');
  expect(element).toHaveTextContent(unlinkTexts.leftWith(EVERYONE_ABOVE));
  await answered(() =>
    screen.getByRole('button', { name: new RegExp(`^${treeChangesTexts.undo}`, 'u') }).click(),
  );
  expect(element).toHaveTextContent(treeChangesTexts.undone);
  expect(findPerson('old-father')).not.toBeNull();
  expect(findPerson('father')?.father).toBe('old-father');
});

test('does not open the sheet of a person who left', async () => {
  await open('side');
  await send(REASON);
  expect(findPerson('side')).toBeNull();
  expect(treePageActions.openPerson).not.toHaveBeenCalled();
});

test('sends a change once, however many times the button is pressed', async () => {
  await open('side');
  fireEvent.change(reasonField(), { target: { value: REASON } });
  const button = screen.getByRole('button', { name: unlinkTexts.remove });
  await answered(() => {
    button.click();
    button.click();
  });
  expect(treePageActions.showNotice).toHaveBeenCalledOnce();
});

test('keeps the window and the reason when the change is not saved', async () => {
  const store = await open('father');
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  await send(REASON);
  expect(screen.getByTestId('status')).toHaveTextContent(copy.text.failure);
  expect(reasonField()).toHaveValue(REASON);
  await press(unlinkTexts.cancel);
  await pressElement('confirm-keep');
  expect(openWindows().has(WindowName.UNLINK)).toBe(true);
  await leave();
  expect(openWindows().has(WindowName.UNLINK)).toBe(false);
  await answered(() => pageAction('openUnlink')('father'));
  expect(screen.getByRole('dialog')).toHaveTextContent(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await press(suggestionsTexts.retry);
  await press(unlinkTexts.cancel);
  expect(openWindows().has(WindowName.UNLINK)).toBe(false);
});

test('closes only the question with Escape', async () => {
  await open('father');
  fireEvent.change(reasonField(), { target: { value: REASON } });
  await press(unlinkTexts.cancel);
  await answered(() => {
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(openWindows().has(WindowName.UNLINK)).toBe(true);
  expect(reasonField()).toHaveValue(REASON);
});

test('asks before the page reloads over a written reason', async () => {
  await open('father');
  const reload = vi.fn<() => void>();
  confirmOpenForms(reload);
  expect(reload).toHaveBeenCalledOnce();
  reload.mockClear();
  fireEvent.change(reasonField(), { target: { value: REASON } });
  confirmOpenForms(reload);
  expect(reload).not.toHaveBeenCalled();
  await pressElement('confirm-discard');
  expect(reload).toHaveBeenCalledOnce();
});

test('says when nothing is probable, and closes for who cannot change the tree', async () => {
  await open('child');
  expect(screen.getByRole('dialog')).toHaveTextContent(unlinkTexts.settled);
  await leave();
  await open('father', RELATIVE_EMAIL);
  expect(screen.queryByRole('dialog')).toBeNull();
});
