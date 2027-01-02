import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import {
  closeWindow,
  openedWindow,
  watchWindows,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { startCorrection } from '#source/client/corrections/correction-window';
import { TextPart } from '#source/client/family/document-text';
import { family } from '#source/client/family/family-store';
import { approve as startApproval } from '#source/client/suggestions/review-flow';
import { loadSuggestions } from '#source/client/suggestions/suggestions-client';
import {
  correctionSubject,
  correctionTexts,
  lineRulesOf,
  suggestedByText,
} from '#source/client/texts/correction-texts';
import { formCopy } from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { SuggestionKind, SuggestionStatus } from '#source/infrastructure/wire-format';
import { failRequests } from '#tests/client/access/fakes/failed-requests';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { choose, isOpen, press, statusText, write } from '#tests/client/forms/fakes/form-page';
import { treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { showTreeScreen } from '#tests/client/tree-changes/fakes/tree-screen';
import { answerQuestion } from '#tests/client/windows/discard-answer';
import { answered } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { sceneFamily } from '#tests/support/scene-family';
import {
  ADMINISTRATOR_EMAIL,
  RELATIVE_EMAIL,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const TRANSCRIPTION = 'First Gil & line\nSecond line\nVigario Sample';
const openDocument = vi.fn<(id: string) => void>();
const openSuggestions = vi.fn<(id?: string) => void>();
const suggestion = {
  autor: 'Eva',
  documentoId: 'book',
  documentoTexto: TextPart.SUMMARY,
  mensagem: 'Better text',
  pessoaNome: 'Sample',
  tipo: SuggestionKind.DOCUMENT,
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => setAccessRole(roleAs(AccessProfile.FAMILY)));

async function approveSent(store: MemoryStore): Promise<void> {
  await start(ADMINISTRATOR_EMAIL, store);
  const { suggestions } = await loadSuggestions(true);
  await answered(() => {
    for (const sent of suggestions) {
      startApproval(sent);
    }
  });
}

async function open(email: string, value: string, store = memoryStore()): Promise<MemoryStore> {
  await start(email, store);
  await answered(() => pageAction('openCorrection')(value));
  return store;
}

async function save(text: string, button = correctionTexts.save): Promise<void> {
  write(correctionTexts.written, text);
  await press(button);
}

async function start(email: string, store: MemoryStore): Promise<void> {
  showTreeScreen(email, store);
  watchWindows(vi.fn<() => void>());
  setBuiltFamily(sceneFamily, { entries: [], failure: null });
  const isOwner = email === ADMINISTRATOR_EMAIL;
  setAccessRole(roleAs(isOwner ? AccessProfile.OWNER : AccessProfile.FAMILY));
  registerPageActions({ openDocument, openSuggestions });
  await answered(startCorrection);
}

function summaryText(): string | undefined {
  const [first] = family().documents;
  return first?.modernText;
}

test('changes the summary at once for the administrator', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,summary');
  expect(screen.getByRole('textbox')).toHaveValue('Sample text');
  expect(within(screen.getByRole('dialog')).queryByRole('combobox')).toBeNull();
  await answered(() => openedWindow(WindowName.DOCUMENT, 'book'));
  await save('Better text');
  expect(summaryText()).toBe('Better text');
  expect(isOpen(WindowName.CORRECTION)).toBe(false);
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('book');
});

test('lets the administrator save when the access arrives after the address', async () => {
  await open(RELATIVE_EMAIL, 'book,summary');
  expect(screen.queryByRole('button', { name: correctionTexts.save })).toBeNull();
  expect(screen.getByRole('button', { name: correctionTexts.send })).toBeVisible();
  serveWorker(ADMINISTRATOR_EMAIL);
  await answered(() => setAccessRole(roleAs(AccessProfile.OWNER)));
  expect(screen.queryByRole('button', { name: correctionTexts.send })).toBeNull();
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(screen.getByTestId('admin-badge')).toBeVisible();
  await save('Better text');
  expect(summaryText()).toBe('Better text');
});

test('keeps what was written before the access arrives, and asks before it is lost', async () => {
  await open(RELATIVE_EMAIL, 'book,summary');
  write(correctionTexts.written, 'Better text');
  await answered(() => setAccessRole(roleAs(AccessProfile.OWNER)));
  expect(screen.getByRole('textbox')).toHaveValue('Better text');
  await answered(() => closeWindow(WindowName.CORRECTION));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  await answerQuestion(pageCopy.discard);
  expect(isOpen(WindowName.CORRECTION)).toBe(false);
});

test('closes without a question when only the access changed', async () => {
  await open(RELATIVE_EMAIL, 'book,summary');
  await answered(() => setAccessRole(roleAs(AccessProfile.OWNER)));
  await answered(() => closeWindow(WindowName.CORRECTION));
  expect(isOpen(WindowName.CORRECTION)).toBe(false);
});

test('says what is wrong before it saves', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,transcription');
  await save(' ');
  expect(statusText()).toBe(correctionTexts.textMissing);
  await save(TRANSCRIPTION);
  expect(statusText()).toBe(correctionTexts.textUnchanged);
  await save('Only one line');
  expect(statusText()).toBe(lineRulesOf(TextPart.TRANSCRIPTION)?.changed);
  expect(isOpen(WindowName.CORRECTION)).toBe(true);
});

test('keeps the text when the server fails', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,summary');
  failRequests();
  await save('Better text');
  expect(statusText()).toBe(copy.text.failure);
  expect(screen.getByRole('textbox')).toHaveValue('Better text');
});

test('sends what a relative wrote as a suggestion about that text', async () => {
  const store = await open(RELATIVE_EMAIL, 'book,summary');
  await choose(pageCopy.yourName, 'Outra pessoa');
  await save('Better text', correctionTexts.send);
  expect(statusText()).toBe(formCopy.nameMissing);
  write(pageCopy.writeYourName, 'Iris Campo');
  await save('Better text', correctionTexts.send);
  expect(storedRecord(store, 'Better text')).toMatchObject({
    autor: 'Iris Campo',
    documentoId: 'book',
    documentoTexto: TextPart.SUMMARY,
    mensagem: 'Better text',
    pessoaNome: correctionSubject(TextPart.SUMMARY, 'Sample book'),
    tipo: SuggestionKind.DOCUMENT,
  });
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(correctionTexts.sent);
  expect(summaryText()).toBe('Sample text');
  expect(isOpen(WindowName.CORRECTION)).toBe(false);
});

test('shows both texts of a suggestion and changes the text when it is approved', async () => {
  const store = memoryStore();
  await sendSuggestion(store, suggestion);
  await approveSent(store);
  const current = screen.getByText(correctionTexts.current).parentElement;
  expect(screen.getByText(suggestedByText('Eva'))).toBeVisible();
  expect(current).toHaveTextContent('Sample text');
  expect(screen.getByRole('mark')).toHaveTextContent('Sample');
  write(correctionTexts.suggested, 'Sample texts');
  expect(screen.getByRole('mark')).toHaveTextContent(/^text$/u);
  write(correctionTexts.suggested, 'Better text still');
  await press(correctionTexts.approve);
  expect(summaryText()).toBe('Better text still');
  expect(openSuggestions).toHaveBeenCalledOnce();
  const { suggestions: reviewed } = await loadSuggestions(true);
  expect(reviewed.map(({ status }) => status)).toStrictEqual([SuggestionStatus.ADDED]);
});

test('forgets the suggestion when the text is opened again', async () => {
  const store = memoryStore();
  await sendSuggestion(store, suggestion);
  await approveSent(store);
  await answered(() => closeWindow(WindowName.CORRECTION));
  await answered(() => pageAction('openCorrection')('book,summary'));
  expect(screen.queryByText(correctionTexts.current)).toBeNull();
  expect(screen.getByRole('textbox', { name: correctionTexts.written })).toHaveValue('Sample text');
});

test.each(['book,other', 'other,summary', ''])(
  'stays closed for an unknown document or text',
  async (value) => {
    await open(ADMINISTRATOR_EMAIL, value);
    expect(isOpen(WindowName.CORRECTION)).toBe(false);
  },
);
