import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import { textAt } from '#source/client/app/api-client';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { TextPart } from '#source/client/family/document-text';
import { family } from '#source/client/family/family-store';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { correctionTexts } from '#source/client/texts/correction-texts';
import {
  doneText,
  eventText,
  openFileText,
  statusText,
  suggestionsTexts,
} from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { SuggestionEventKind, SuggestionStatus } from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showTreeScreen } from '#tests/client/tree-changes/fakes/tree-screen';
import { answered, settledAtOnce } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  RELATIVE_EMAIL,
  sendJson,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const MESSAGE = 'He was born on the island.';
const suggestion = {
  acao: 'correcao',
  autor: 'Eva',
  mensagem: MESSAGE,
  pessoaId: 'grandfather',
  pessoaNome: 'Gil Lago Filho',
  tipo: 'pessoa',
};
const actions = {
  openCorrection: vi.fn<OpenWith>(),
  openEdit: vi.fn<OpenWith>(),
  openPerson: vi.fn<(id: string) => void>(),
  openSuggestion: vi.fn<(id: string | null) => void>(),
  showToast: vi.fn<(text: string) => void>(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => answered(() => closeWindow(WindowName.SUGGESTIONS)));

async function ask(id = ''): Promise<void> {
  await answered(() => pageAction('openSuggestions')(id));
}

function failRequests(): void {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: HttpStatus.FAILURE })),
  );
}

function note(): HTMLElement {
  return screen.getByRole('textbox');
}

async function openAs(email: string, store: MemoryStore, id = ''): Promise<void> {
  await answered(() => closeWindow(WindowName.SUGGESTIONS));
  showTreeScreen(email, store);
  registerPageActions(actions);
  await answered(startSuggestions);
  await ask(id);
}

async function openDiscard(): Promise<void> {
  const store = memoryStore();
  await sendSuggestion(store, {
    acao: 'descartar',
    autor: 'Eva',
    hipoteseId: 'inside',
    hipoteseTitulo: 'Born in 1930',
    mensagem: 'No.',
    tipo: 'hipotese',
  });
  await openAs(ADMINISTRATOR_EMAIL, store);
  await press(/No\./u);
  await press(suggestionsTexts.approve);
}

async function press(name: RegExp | string): Promise<void> {
  await answered(() => screen.getByRole('button', { name }).click());
}

async function send(text: string, button: string): Promise<void> {
  fireEvent.change(note(), { target: { value: text } });
  await press(button);
}

async function sendStatus(store: MemoryStore, id: string, next: SuggestionStatus): Promise<void> {
  await sendJson(store, 'PATCH', `/api/sugestoes/${id}`, {
    email: ADMINISTRATOR_EMAIL,
    mensagem: '',
    status: next,
  });
}

function shown(): HTMLElement {
  return screen.getByRole('dialog');
}

function status(): HTMLElement {
  return screen.getByTestId('status');
}

async function storeWithSuggestion(changes: object = {}): Promise<MemoryStore> {
  const store = memoryStore();
  await sendSuggestion(store, { ...suggestion, ...changes }, RELATIVE_EMAIL);
  return store;
}

test('asks who sent a suggestion, and reads the answer', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  expect(shown()).toHaveAccessibleName(suggestionsTexts.received);
  await press(/island/u);
  expect(shown()).toHaveTextContent('n. 01/02/1930');
  expect(shown()).toHaveTextContent('03/04/1999');
  await press(suggestionsTexts.ask);
  expect(note()).toHaveFocus();
  await send(' ', suggestionsTexts.confirmQuestion);
  expect(status()).toHaveTextContent(suggestionsTexts.textMissing);
  expect(note()).toHaveFocus();
  await send('Which island?', suggestionsTexts.confirmQuestion);
  expect(actions.showToast).toHaveBeenLastCalledWith(doneText(SuggestionStatus.WAITING));
  expect(shown()).toHaveTextContent(suggestionsTexts.noneNew);
  await openAs(RELATIVE_EMAIL, store);
  expect(shown()).toHaveAccessibleName(suggestionsTexts.sent);
  expect(shown()).toHaveTextContent(statusText(SuggestionStatus.WAITING, false));
  await press(/island/u);
  expect(shown()).toHaveTextContent('Which island?');
  expect(screen.queryByRole('button', { name: suggestionsTexts.cancel })).toBeNull();
  expect(note()).not.toHaveFocus();
  await send('The green one.', suggestionsTexts.reply);
  expect(actions.showToast).toHaveBeenLastCalledWith(suggestionsTexts.replySent);
  await openAs(ADMINISTRATOR_EMAIL, store);
  await press(/island/u);
  expect(shown()).toHaveTextContent(eventText(SuggestionEventKind.REPLY));
  expect(shown()).toHaveTextContent('The green one.');
});

test('takes an approved suggestion to the record, and says when it entered', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  await press(/island/u);
  await press(suggestionsTexts.approve);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(actions.openEdit).toHaveBeenCalledExactlyOnceWith(
    'grandfather',
    expect.objectContaining({ message: MESSAGE }),
  );
  const id = textAt(storedRecord(store, MESSAGE), 'id');
  await sendStatus(store, id, SuggestionStatus.APPROVED);
  await ask(id);
  expect(shown()).toHaveTextContent(statusText(SuggestionStatus.APPROVED, true));
  await press(suggestionsTexts.added);
  expect(actions.showToast).toHaveBeenLastCalledWith(doneText(SuggestionStatus.ADDED));
  expect(shown()).toHaveTextContent(statusText(SuggestionStatus.ADDED, true));
  await press(/island/u);
  await press(suggestionsTexts.reopen);
  expect(actions.showToast).toHaveBeenLastCalledWith(doneText(SuggestionStatus.PENDING));
});

test('shows both texts of a correction, and takes it to the document', async () => {
  const store = memoryStore();
  await sendSuggestion(store, {
    autor: 'Eva',
    documentoId: 'book',
    documentoTexto: TextPart.SUMMARY,
    mensagem: 'Better text',
    pessoaNome: 'Sample',
    tipo: 'documento',
  });
  await openAs(ADMINISTRATOR_EMAIL, store);
  await press(/Better text/u);
  expect(screen.getByRole('heading', { name: correctionTexts.current })).toBeVisible();
  expect(screen.getByText('Better', { exact: false })).toBeVisible();
  await press(suggestionsTexts.approve);
  expect(actions.openCorrection).toHaveBeenCalledExactlyOnceWith(
    'book,summary',
    expect.objectContaining({ message: 'Better text' }),
  );
});

test('discards a hypothesis without opening the person', async () => {
  await openDiscard();
  expect(status()).toHaveTextContent(treeChangesTexts.hypothesisHint);
  await press(suggestionsTexts.confirmApproval);
  expect(family().hypotheses.map(({ id }) => id)).toStrictEqual(['outside']);
  expect(actions.openEdit).not.toHaveBeenCalled();
  expect(shown()).toHaveTextContent(suggestionsTexts.noneNew);
});

test('keeps a hypothesis when the server does not discard it', async () => {
  await openDiscard();
  failRequests();
  await press(suggestionsTexts.confirmApproval);
  expect(status()).toHaveTextContent(copy.text.failure);
  expect(family().hypotheses.map(({ id }) => id)).toContain('inside');
});

test('goes back from the note, from the suggestion, and to the person', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  await press(/island/u);
  await press(suggestionsTexts.refuse);
  expect(note()).toHaveFocus();
  await press(suggestionsTexts.cancel);
  expect(screen.queryByRole('textbox')).toBeNull();
  await press(suggestionsTexts.back);
  expect(shown()).toHaveAccessibleName(suggestionsTexts.received);
  await press(/island/u);
  await press(suggestionsTexts.openPerson);
  expect(actions.openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('lets an administrator reply to a question about their own suggestion', async () => {
  const store = memoryStore();
  await sendSuggestion(store, suggestion, ADMINISTRATOR_EMAIL);
  await openAs(ADMINISTRATOR_EMAIL, store);
  await press(/island/u);
  expect(screen.queryByRole('button', { name: suggestionsTexts.replyOwn })).toBeNull();
  await press(suggestionsTexts.ask);
  await send('Which island?', suggestionsTexts.confirmQuestion);
  await press(/^Esperando/u);
  await press(/island/u);
  await press(suggestionsTexts.replyOwn);
  expect(note()).toHaveFocus();
  await send('The green one.', suggestionsTexts.reply);
  expect(actions.showToast).toHaveBeenLastCalledWith(suggestionsTexts.replySent);
});

test('sends an answer once, and updates the list when it arrives after going back', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  await press(/island/u);
  await press(suggestionsTexts.refuse);
  const request = vi.fn<typeof fetch>(fetch);
  vi.stubGlobal('fetch', request);
  settledAtOnce(() => {
    screen.getByRole('button', { name: suggestionsTexts.confirmRefusal }).click();
    screen.getByRole('button', { name: suggestionsTexts.confirmRefusal }).click();
  });
  settledAtOnce(() => screen.getByRole('button', { name: suggestionsTexts.back }).click());
  expect(screen.getByRole('button', { name: /island/u })).toBeVisible();
  await answered(vi.fn<() => void>());
  expect(request).toHaveBeenCalledOnce();
  expect(shown()).toHaveTextContent(suggestionsTexts.noneNew);
});

test('tells about a failure after going back', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  await press(/island/u);
  await press(suggestionsTexts.refuse);
  failRequests();
  settledAtOnce(() =>
    screen.getByRole('button', { name: suggestionsTexts.confirmRefusal }).click(),
  );
  await press(suggestionsTexts.back);
  expect(actions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
});

test('tells about a failure of an answer without a note', async () => {
  const store = await storeWithSuggestion();
  const id = textAt(storedRecord(store, MESSAGE), 'id');
  await sendStatus(store, id, SuggestionStatus.REFUSED);
  await openAs(ADMINISTRATOR_EMAIL, store, id);
  failRequests();
  await press(suggestionsTexts.reopen);
  expect(actions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
});

test('opens the suggestion of the address, about something outside the tree', async () => {
  const store = await storeWithSuggestion({ pessoaId: '', pessoaNome: 'Old house' });
  const id = textAt(storedRecord(store, 'Old house'), 'id');
  await openAs(ADMINISTRATOR_EMAIL, store, id);
  expect(shown()).toHaveTextContent('Old house');
  await ask('unknown');
  expect(screen.getByRole('button', { name: /island/u })).toBeVisible();
  expect(openWindows().get(WindowName.SUGGESTIONS)).toBe('');
});

test('tells who never sent a suggestion how to do it', async () => {
  await openAs(RELATIVE_EMAIL, memoryStore());
  expect(shown()).toHaveTextContent(suggestionsTexts.emptyOwnHint);
});

test('offers to load again after a failure', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await ask();
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await press(suggestionsTexts.retry);
  expect(shown()).toHaveTextContent(MESSAGE);
});

test('shows a known administrator the received title while the answer is on the way', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  setAccessRole(roleAs(AccessProfile.FAMILY));
  storeText(StorageKey.ADMINISTRATOR, 'true');
  settledAtOnce(() => pageAction('openSuggestions')());
  expect(shown()).toHaveAccessibleName(suggestionsTexts.received);
  expect(shown()).toHaveTextContent(suggestionsTexts.loading);
  storeText(StorageKey.ADMINISTRATOR, null);
  settledAtOnce(() => pageAction('openSuggestions')());
  expect(shown()).toHaveAccessibleName(suggestionsTexts.sent);
});

test('does not show the list of a sender when only the role fails', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  const failure = Response.json({ error: copy.text.failure }, { status: HttpStatus.FAILURE });
  const request = vi.fn<typeof fetch>(() => Promise.resolve(failure));
  vi.stubGlobal('fetch', request);
  await ask();
  expect(request).toHaveBeenCalledOnce();
  expect(shown()).toHaveTextContent(copy.text.failure);
});

test('shows the files that came with a suggestion', async () => {
  const files = [
    { id: 'one', nome: 'photo.jpg', tamanho: 2048, tipo: 'image/jpeg' },
    { id: 'two', nome: 'record.pdf', tamanho: 0, tipo: 'application/pdf' },
  ];
  await openAs(ADMINISTRATOR_EMAIL, memoryStore());
  vi.stubGlobal('fetch', () =>
    Promise.resolve(
      Response.json({
        ...roleAs(AccessProfile.OWNER),
        ok: true,
        sugestoes: [
          {
            acaoTexto: 'Photo or document',
            arquivos: files,
            autor: 'Eva',
            criadoEm: '2026-03-04T12:00:00Z',
            id: 'sent',
            mensagem: MESSAGE,
            pessoaId: 'child',
            pessoaNome: 'Ana',
            status: 'pendente',
          },
        ],
      }),
    ),
  );
  await ask('sent');
  expect(shown()).toHaveTextContent('Photo or document');
  const photo = screen.getByRole('link', { name: openFileText('photo.jpg') });
  expect(photo).toHaveAttribute('data-file', 'photo.jpg');
  expect(photo).toContainElement(screen.getByRole('presentation'));
  expect(screen.getByRole('link', { name: openFileText('record.pdf') })).toBeVisible();
  expect(shown()).toHaveTextContent(suggestionsTexts.unknownSender);
  expect(shown()).toHaveTextContent('Beto Lago e Clara do Bosque');
  failRequests();
  await press(suggestionsTexts.refuse);
  await press(suggestionsTexts.confirmRefusal);
  expect(status()).toHaveTextContent(copy.text.failure);
});

test('offers to suggest to who sends, with or without suggestions', async () => {
  for (const store of [memoryStore(), await storeWithSuggestion()]) {
    await openAs(RELATIVE_EMAIL, store);
    await press(suggestionsTexts.suggest);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(actions.openSuggestion).toHaveBeenLastCalledWith(null);
  }
  await openAs(ADMINISTRATOR_EMAIL, memoryStore());
  expect(screen.queryByRole('button', { name: suggestionsTexts.suggest })).toBeNull();
});

type OpenWith = (value: string, suggestion?: unknown) => void;
