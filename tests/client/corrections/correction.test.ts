import { beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import { openedWindow, watchWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { startCorrection } from '#source/client/corrections/correction';
import { startDiscardConfirmation } from '#source/client/dialogs/discard-confirmation';
import { TextPart } from '#source/client/family/document-text';
import { family } from '#source/client/family/family-store';
import { startSuggestions } from '#source/client/suggestions/suggestions-dialog';
import {
  correctionSubject,
  correctionTexts,
  lineRulesOf,
} from '#source/client/texts/correction-texts';
import { formCopy } from '#source/client/texts/forms-texts';
import { statusText } from '#source/client/texts/suggestions-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { SuggestionKind, SuggestionStatus } from '#source/infrastructure/wire-format';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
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
  watchWindows(vi.fn<() => void>());
});

async function open(email: string, value: string, store = memoryStore()): Promise<MemoryStore> {
  start(email, store);
  pageAction('openCorrection')(value);
  await settledAnswers();
  return store;
}

async function send(text: string): Promise<void> {
  controlOf('correction-message').value = text;
  controlOf('correction-form').requestSubmit();
  await settledAnswers();
}

function start(email: string, store: MemoryStore): void {
  showTreePage(email, store);
  setBuiltFamily(sceneFamily, { entries: [], failure: null });
  const isOwner = email === ADMINISTRATOR_EMAIL;
  setAccessRole(roleAs(isOwner ? AccessProfile.OWNER : AccessProfile.FAMILY));
  registerPageActions({ openDocument });
  startDiscardConfirmation();
  startSuggestions();
  startCorrection();
}

function summaryText(): string | undefined {
  const [first] = family().documents;
  return first?.modernText;
}

function problemText(): string {
  return controlOf('correction-status').textContent;
}

test('changes the summary at once for the administrator', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,summary');
  expect(controlOf('correction-message').textContent).toBe('Sample text');
  expect(controlsLike({ data: { element: 'correction-sender' } })).toHaveLength(0);
  openedWindow(WindowName.DOCUMENT, 'book');
  await send('Better text');
  expect(summaryText()).toBe('Better text');
  expect(controlOf('correction-modal').hidden).toBe(true);
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('book');
});

test('says what is wrong before it saves', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,transcription');
  await send(' ');
  expect(problemText()).toBe(correctionTexts.textMissing);
  await send(TRANSCRIPTION);
  expect(problemText()).toBe(correctionTexts.textUnchanged);
  await send('Only one line');
  expect(problemText()).toBe(lineRulesOf(TextPart.TRANSCRIPTION)?.changed);
  expect(controlOf('correction-modal').hidden).toBe(false);
});

test('keeps the text when the server fails', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,summary');
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  await send('Better text');
  expect(problemText()).toBe(copy.text.failure);
  expect(controlOf('correction-modal').hidden).toBe(false);
});

test('sends what a relative wrote as a suggestion about that text', async () => {
  const store = await open(RELATIVE_EMAIL, 'book,summary');
  controlOf('correction-sender').value = '';
  await send('Better text');
  expect(problemText()).toBe(formCopy.nameMissing);
  controlOf('correction-sender').value = 'aunt';
  await send('Better text');
  expect(storedRecord(store, 'Better text')).toMatchObject({
    documentoId: 'book',
    documentoTexto: TextPart.SUMMARY,
    mensagem: 'Better text',
    pessoaNome: correctionSubject(TextPart.SUMMARY, 'Sample book'),
    tipo: SuggestionKind.DOCUMENT,
  });
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(correctionTexts.sent);
  expect(summaryText()).toBe('Sample text');
});

test('shows both texts of a suggestion and changes the text when it is approved', async () => {
  const store = memoryStore();
  await sendSuggestion(store, suggestion);
  start(ADMINISTRATOR_EMAIL, store);
  pageAction('openSuggestions')();
  await settledAnswers();
  press({ data: { suggestion: anyValue } });
  expect(controlOf('suggestions-body').textContent).toContain('Sample text');
  expect(controlOf('suggestions-body').textContent).toContain('Better text');
  press({ data: { statusAction: SuggestionStatus.APPROVED } });
  expect(controlOf('correction-current').textContent).toBe('Sample text');
  expect(controlOf('correction-message').textContent).toBe('Better text');
  await send('Better text still');
  expect(summaryText()).toBe('Better text still');
  await settledAnswers();
  press({ data: { tab: 'resolved' } });
  expect(controlOf('suggestions-body').textContent).toContain(
    statusText(SuggestionStatus.ADDED, true),
  );
});

test('stays closed for an unknown document or text', async () => {
  await open(ADMINISTRATOR_EMAIL, 'book,other');
  expect(controlOf('correction-modal').hidden).toBe(true);
  await open(ADMINISTRATOR_EMAIL, 'other,summary');
  expect(controlOf('correction-modal').hidden).toBe(true);
});
