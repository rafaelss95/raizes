import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, showWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { showToast } from '#source/client/controls/messages';
import { startSuggestionForm } from '#source/client/forms/suggestion-form';
import { formCopy, senderCopy, suggestionCopy } from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  buttonNamed,
  choose,
  discard,
  isOpen,
  press,
  send,
  showFormPage,
  statusText,
  VIEWER_NAME,
  write,
} from '#tests/client/forms/fakes/form-page';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { answered } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';

const AUNT_NAME = 'Eva do Bosque';
const QUESTION = pageCopy.suggestionQuestion;
const SENT = '{"ok":true}';
vi.mock(import('#source/client/controls/messages'), { spy: true });

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => setAccessRole(roleAs(AccessProfile.FAMILY)));

async function open(personId: string | null = null, visitor = {}): Promise<void> {
  await showFormPage(startSuggestionForm, visitor);
  await answered(() => pageAction('openSuggestion')(personId));
}

test('offers no suggestion to who edits the person directly', async () => {
  await showFormPage(startSuggestionForm);
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  for (const personId of [null, 'aunt', 'nobody']) {
    await answered(() => pageAction('openSuggestion')(personId));
    expect(isOpen(WindowName.SUGGESTION)).toBe(false);
  }
});

test('tells a guest that suggestions are not allowed', async () => {
  await showFormPage(startSuggestionForm);
  setAccessRole(roleAs(AccessProfile.GUEST));
  await answered(() => pageAction('openSuggestion')('aunt'));
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
  expect(showToast).toHaveBeenCalledExactlyOnceWith(suggestionCopy.profileRefusal);
});

test('sends a suggestion about a person', async () => {
  await open('aunt');
  const request = stubApi({ body: SENT });
  write(QUESTION, ' She was born in 1960. ');
  await send();
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/sugestoes', expect.anything());
  expect(sentBody(request)).toStrictEqual({
    arquivos: [],
    autor: VIEWER_NAME,
    mensagem: 'She was born in 1960.',
    pessoaId: 'aunt',
    pessoaNome: AUNT_NAME,
    tipo: 'pessoa',
  });
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
  expect(showToast).toHaveBeenCalledExactlyOnceWith(suggestionCopy.sent);
  expect(storedText(StorageKey.AUTHOR)).toBe(VIEWER_NAME);
});

test('sends a general suggestion', async () => {
  await open();
  const request = stubApi({ body: SENT });
  write(QUESTION, 'A cousin is missing');
  await send();
  expect(sentBody(request)).toMatchObject({
    pessoaId: '',
    pessoaNome: suggestionCopy.generalPerson,
    tipo: 'geral',
  });
});

test('keeps the chosen person in the address and the text in the form', async () => {
  await open();
  write(QUESTION, 'A story');
  await choose(pageCopy.aboutWhom, AUNT_NAME);
  expect(openWindows().get(WindowName.SUGGESTION)).toBe('aunt');
  expect(screen.getByRole('textbox', { name: QUESTION })).toHaveValue('A story');
});

test('asks for the name and the message before it sends', async () => {
  await open();
  const request = stubApi();
  await send();
  expect(statusText()).toBe(suggestionCopy.messageMissing);
  await choose(pageCopy.yourName, 'Outra pessoa');
  await send();
  expect(statusText()).toBe(formCopy.nameMissing);
  expect(screen.getByRole('textbox', { name: pageCopy.writeYourName })).toHaveFocus();
  expect(request).not.toHaveBeenCalled();
});

test.each([
  { answers: [{ body: '{"error":"Try later"}', status: 429 }], text: 'Try later' },
  { answers: [{ body: '{"error":""}', status: 500 }], text: formCopy.failure },
  { answers: [{ body: 'not json', status: 502 }], text: formCopy.failure },
  { answers: [{ body: SENT, status: 500 }], text: formCopy.failure },
  { answers: [], text: formCopy.offline },
])('keeps the message when sending fails', async ({ answers, text }) => {
  await open();
  stubApi(...answers);
  write(QUESTION, 'A story');
  await send();
  expect(statusText()).toBe(text);
  expect(screen.getByRole('textbox', { name: QUESTION })).toHaveValue('A story');
  expect(buttonNamed(pageCopy.sendSuggestion)).toBeEnabled();
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
});

test('keeps a message written while the last one is sent', async () => {
  await open();
  const { promise, resolve } = Promise.withResolvers<Response>();
  vi.stubGlobal('fetch', () => promise);
  write(QUESTION, 'A story');
  await send();
  expect(statusText()).toBe(formCopy.saving);
  expect(buttonNamed(pageCopy.sendSuggestion)).toBeDisabled();
  write(QUESTION, 'Another story');
  await answered(() => resolve(new Response(SENT)));
  expect(screen.getByRole('textbox', { name: QUESTION })).toHaveValue('Another story');
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
  expect(showToast).toHaveBeenCalledExactlyOnceWith(suggestionCopy.sent);
});

test('asks before it discards what was written', async () => {
  await open();
  write(QUESTION, 'A story');
  await press(pageCopy.cancel);
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
  await discard();
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
  await answered(() => pageAction('openSuggestion')(null));
  expect(screen.getByRole('textbox', { name: QUESTION })).toHaveValue('');
});

test('closes an untouched form without asking', async () => {
  await open();
  await press(pageCopy.cancel);
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
});

test('suggests the name of the visitor and asks for it first', async () => {
  await open();
  const name = screen.getByRole('combobox', { name: pageCopy.yourName });
  expect(name).toHaveTextContent(VIEWER_NAME);
  await waitFor(() => expect(name).toHaveFocus());
  expect(screen.queryByRole('textbox', { name: pageCopy.writeYourName })).toBeNull();
  expect(screen.queryByRole('button', { name: pageCopy.changeName })).toBeNull();
});

test('sends the name of someone outside the tree', async () => {
  await open();
  await choose(pageCopy.yourName, 'Outra pessoa');
  const request = stubApi({ body: SENT });
  write(pageCopy.writeYourName, '  Iris Campo ');
  write(QUESTION, 'A story');
  await send();
  expect(sentBody(request)).toMatchObject({ autor: 'Iris Campo' });
});

test('keeps the name of the last message until it is changed', async () => {
  await open(null, { storedName: 'Iris Campo' });
  const other = screen.getByRole('textbox', { name: pageCopy.writeYourName });
  expect(other).toHaveValue('Iris Campo');
  expect(other).toBeDisabled();
  expect(other).toHaveAccessibleDescription(senderCopy.lockedName);
  await waitFor(() => expect(screen.getByRole('textbox', { name: QUESTION })).toHaveFocus());
  await press(pageCopy.changeName);
  const name = screen.getByRole('combobox', { name: pageCopy.yourName });
  expect(name).toHaveTextContent(VIEWER_NAME);
  expect(name).toBeEnabled();
  expect(screen.queryByRole('button', { name: pageCopy.changeName })).toBeNull();
});

test('fills in the linked person instead of the last name of the device', async () => {
  await open(null, { linkedPersonId: 'aunt', storedName: 'Iris Campo' });
  const name = screen.getByRole('combobox', { name: pageCopy.yourName });
  expect(name).toHaveTextContent(AUNT_NAME);
  expect(name).toBeEnabled();
  await waitFor(() => expect(screen.getByRole('textbox', { name: QUESTION })).toHaveFocus());
});

test('closes when the address leaves the suggestion', async () => {
  await open('aunt');
  await answered(() => showWindows(new Map()));
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
  await answered(() => closeWindow(WindowName.SUGGESTION));
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
});
