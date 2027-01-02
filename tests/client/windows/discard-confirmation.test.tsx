import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { closeWindow, showWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { startHypothesisForm } from '#source/client/forms/hypothesis-form';
import { startSuggestionForm } from '#source/client/forms/suggestion-form';
import { pageCopy } from '#source/client/texts/page-texts';
import { isOpen, press, showFormPage, write } from '#tests/client/forms/fakes/form-page';
import { answerQuestion } from '#tests/client/windows/discard-answer';
import { answered } from '#tests/client/windows/screen-page';

beforeEach(async () => {
  await showFormPage(() => {
    startHypothesisForm();
    startSuggestionForm();
  });
  await answered(() => pageAction('openSuggestion')(null));
});

function message(): HTMLElement {
  return screen.getByRole('textbox', { hidden: true, name: pageCopy.suggestionQuestion });
}

function pressEscape(): Promise<void> {
  return answered(() => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  });
}

async function writeAndCancel(): Promise<void> {
  write(pageCopy.suggestionQuestion, 'A story');
  message().focus();
  await press(pageCopy.cancel);
}

test('closes an untouched form without asking', async () => {
  await press(pageCopy.cancel);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
});

test('asks before it discards what was written', async () => {
  await writeAndCancel();
  const question = screen.getByRole('alertdialog', { name: pageCopy.discardTitle });
  expect(question).toHaveAccessibleDescription(pageCopy.discardText);
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
  const keep = screen.getByRole('button', { name: pageCopy.cancel });
  await waitFor(() => expect(keep).toHaveFocus());
  await answerQuestion(pageCopy.discard);
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
  await answered(() => pageAction('openSuggestion')(null));
  expect(message()).toHaveValue('');
});

test('keeps what was written with the button or a press outside', async () => {
  await writeAndCancel();
  await answerQuestion(pageCopy.cancel);
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(message()).toHaveValue('A story');
  await waitFor(() => expect(message()).toHaveFocus());
  await writeAndCancel();
  await answered(() => screen.getByRole('alertdialog').click());
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
});

test('asks with Escape and keeps the text with another', async () => {
  write(pageCopy.suggestionQuestion, 'A story');
  await pressEscape();
  expect(screen.getByRole('alertdialog')).toBeVisible();
  await pressEscape();
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
});

test('keeps the form open when the address asks to close it again', async () => {
  write(pageCopy.suggestionQuestion, 'A story');
  await answered(() => showWindows(new Map()));
  await answered(() => showWindows(new Map()));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
});

test('closes an untouched form while it asks about another', async () => {
  await answered(() => closeWindow(WindowName.SUGGESTION));
  await answered(() => pageAction('openHypothesisReview')('outside'));
  await answered(() => pageAction('openSuggestion')(null));
  write(pageCopy.suggestionQuestion, 'A story');
  await answered(() => showWindows(new Map()));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(false);
});

test('stays open for the press of Escape that opened it', async () => {
  const earlierPress = new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' });
  await writeAndCancel();
  await answered(() => {
    document.body.dispatchEvent(earlierPress);
  });
  expect(screen.getByRole('alertdialog')).toBeVisible();
  await pressEscape();
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
});
