import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import { textAt } from '#source/client/app/api-client';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { startSuggestions } from '#source/client/suggestions/suggestions-dialog';
import {
  doneText,
  eventText,
  statusText,
  suggestionsTexts,
} from '#source/client/texts/suggestions-texts';
import { startEdit } from '#source/client/tree-changes/edit-dialog';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { SuggestionEventKind, SuggestionStatus } from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlOf,
  controlsLike,
  press,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import {
  ADMINISTRATOR_EMAIL,
  RELATIVE_EMAIL,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const HOUR_IN_MILLISECONDS = 3_600_000;
const MESSAGE = 'He was born on the island.';
const suggestion = {
  acao: 'correcao',
  autor: 'Eva',
  mensagem: MESSAGE,
  pessoaId: 'grandfather',
  pessoaNome: 'Gil Lago Filho',
  tipo: 'pessoa',
};
const clock = { time: Date.parse('2026-03-05T00:00:00Z') };
const actions = { openPerson: vi.fn<(id: string) => void>(), showToast: vi.fn<ShowText>() };

async function openAs(email: string, store: MemoryStore, id = ''): Promise<void> {
  showControlsPage();
  clock.time += HOUR_IN_MILLISECONDS;
  vi.setSystemTime(clock.time);
  showAddress('');
  setFamily(sampleFamily);
  serveWorker(email, store);
  registerPageActions(actions);
  startSuggestions();
  startEdit();
  pageAction('openSuggestions')(id);
  expect(bodyText()).toBe(suggestionsTexts.loading);
  await settledAnswers();
}

function bodyText(): string {
  return controlOf('suggestions-body').textContent;
}

async function send(text: string): Promise<void> {
  controlOf('suggestion-note').value = text;
  controlOf('suggestion-note-form').requestSubmit();
  await settledAnswers();
}

async function storeWithSuggestion(changes: object = {}): Promise<MemoryStore> {
  const store = memoryStore();
  await sendSuggestion(store, { ...suggestion, ...changes }, RELATIVE_EMAIL);
  return store;
}

test('asks who sent a suggestion, reads the answer, and approves it', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  expect(bodyText()).toContain(MESSAGE);
  expect(controlOf('suggestions-head').textContent).toContain(suggestionsTexts.received);
  press({ data: { suggestion: anyValue } });
  expect(bodyText()).toContain('n. 01/02/1930');
  expect(bodyText()).toContain('03/04/1999');
  press({ data: { statusAction: SuggestionStatus.WAITING } });
  expect(FakeElement.focused).toBe(controlOf('suggestion-note'));
  await send(' ');
  expect(controlOf('suggestion-note-hint').textContent).toBe(suggestionsTexts.textMissing);
  await send('Which island?');
  expect(actions.showToast).toHaveBeenLastCalledWith(doneText(SuggestionStatus.WAITING));
  expect(bodyText()).toContain(suggestionsTexts.noneNew);
  await openAs(RELATIVE_EMAIL, store);
  expect(controlOf('suggestions-head').textContent).toBe(suggestionsTexts.sent);
  expect(bodyText()).toContain(statusText(SuggestionStatus.WAITING, false));
  press({ data: { suggestion: anyValue } });
  expect(bodyText()).toContain('Which island?');
  expect(controlsLike({ data: { cancel: anyValue } })).toHaveLength(0);
  await send('The green one.');
  expect(actions.showToast).toHaveBeenLastCalledWith(suggestionsTexts.replySent);
  await openAs(ADMINISTRATOR_EMAIL, store);
  press({ data: { suggestion: anyValue } });
  expect(bodyText()).toContain(eventText(SuggestionEventKind.REPLY));
  press({ data: { statusAction: SuggestionStatus.APPROVED } });
  expect(controlOf('suggestions-modal').hidden).toBe(true);
  expect(controlOf('edit-modal').hidden).toBe(false);
  press({ data: { approveOnly: anyValue } });
  await settledAnswers();
  expect(actions.showToast).toHaveBeenLastCalledWith(doneText(SuggestionStatus.APPROVED));
  press({ data: { tab: 'resolved' } });
  expect(bodyText()).toContain(statusText(SuggestionStatus.APPROVED, true));
  press({ data: { suggestion: anyValue } });
  press({ data: { statusAction: SuggestionStatus.ADDED } });
  await settledAnswers();
  expect(actions.showToast).toHaveBeenLastCalledWith(doneText(SuggestionStatus.ADDED));
});

test('goes back from the note, from the suggestion, and to the person', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  press({ data: { suggestion: anyValue } });
  press({ data: { statusAction: SuggestionStatus.REFUSED } });
  expect(controlsLike({ data: { element: 'suggestion-note' } })).toHaveLength(1);
  press({ data: { cancel: anyValue } });
  expect(controlsLike({ data: { element: 'suggestion-note' } })).toHaveLength(0);
  press({ data: { back: anyValue } });
  expect(controlsLike({ data: { suggestion: anyValue } })).toHaveLength(1);
  press({ data: { suggestion: anyValue } });
  press({ data: { openPerson: anyValue } });
  expect(actions.openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(controlOf('suggestions-modal').hidden).toBe(true);
});

test('lets an administrator reply to a question about their own suggestion', async () => {
  const store = memoryStore();
  await sendSuggestion(store, suggestion, ADMINISTRATOR_EMAIL);
  await openAs(ADMINISTRATOR_EMAIL, store);
  press({ data: { suggestion: anyValue } });
  expect(controlsLike({ data: { reply: anyValue } })).toHaveLength(0);
  press({ data: { statusAction: SuggestionStatus.WAITING } });
  await send('Which island?');
  press({ data: { tab: 'waiting' } });
  press({ data: { suggestion: anyValue } });
  press({ data: { reply: anyValue } });
  expect(FakeElement.focused).toBe(controlOf('suggestion-note'));
  await send('The green one.');
  expect(actions.showToast).toHaveBeenLastCalledWith(suggestionsTexts.replySent);
});

test('updates the list when the answer arrives after going back', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  press({ data: { suggestion: anyValue } });
  press({ data: { statusAction: SuggestionStatus.REFUSED } });
  controlOf('suggestion-note-form').requestSubmit();
  press({ data: { back: anyValue } });
  expect(controlsLike({ data: { suggestion: anyValue } })).toHaveLength(1);
  await settledAnswers();
  expect(bodyText()).toContain(suggestionsTexts.noneNew);
});

test('tells about a failure after going back', async () => {
  await openAs(ADMINISTRATOR_EMAIL, await storeWithSuggestion());
  press({ data: { suggestion: anyValue } });
  press({ data: { statusAction: SuggestionStatus.REFUSED } });
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  controlOf('suggestion-note-form').requestSubmit();
  press({ data: { back: anyValue } });
  await settledAnswers();
  expect(actions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
});

test('opens the suggestion of the address, about something outside the tree', async () => {
  const changes = { pessoaId: '', pessoaNome: 'Old house' };
  const store = await storeWithSuggestion(changes);
  const id = textAt(storedRecord(store, 'Old house'), 'id');
  await openAs(ADMINISTRATOR_EMAIL, store, id);
  expect(bodyText()).toContain('Old house');
  await openAs(ADMINISTRATOR_EMAIL, store, 'unknown');
  expect(controlsLike({ data: { suggestion: anyValue } })).toHaveLength(1);
});

test('tells who never sent a suggestion how to do it', async () => {
  await openAs(RELATIVE_EMAIL, memoryStore());
  expect(bodyText()).toContain(suggestionsTexts.emptyOwnHint);
});

test('offers to load again after a failure', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  press({ data: { suggestion: anyValue } });
  press({ data: { statusAction: SuggestionStatus.REFUSED } });
  await send('No.');
  expect(controlOf('suggestion-note-hint').classList.contains('error')).toBe(true);
  pageAction('openSuggestions')('');
  await settledAnswers();
  serveWorker(ADMINISTRATOR_EMAIL, store);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  expect(bodyText()).toContain(MESSAGE);
});

test('shows a known administrator the received title while the answer is on the way', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  setAccessRole(roleAs(AccessProfile.FAMILY));
  storeText(StorageKey.ADMINISTRATOR, 'true');
  pageAction('openSuggestions')('');
  expect(controlOf('suggestions-head').textContent).toBe(suggestionsTexts.received);
  storeText(StorageKey.ADMINISTRATOR, null);
  pageAction('openSuggestions')('');
  expect(controlOf('suggestions-head').textContent).toBe(suggestionsTexts.sent);
});

test('does not show the list of a sender when only the role fails', async () => {
  const store = await storeWithSuggestion();
  await openAs(ADMINISTRATOR_EMAIL, store);
  const failure = Response.json({ error: copy.text.failure }, { status: 500 });
  const request = vi.fn<typeof fetch>(() => Promise.resolve(failure));
  vi.stubGlobal('fetch', request);
  pageAction('openSuggestions')('');
  await settledAnswers();
  expect(request).toHaveBeenCalledOnce();
  expect(bodyText()).toContain(copy.text.failure);
});

test('shows the files that came with a suggestion', async () => {
  const store = await storeWithSuggestion();
  const answer = {
    ...roleAs(AccessProfile.OWNER),
    ok: true,
    sugestoes: [
      {
        acaoTexto: 'Photo or document',
        arquivos: [
          { id: 'one', nome: 'photo.jpg', tamanho: 2048, tipo: 'image/jpeg' },
          { id: 'two', nome: 'record.pdf', tamanho: 0, tipo: 'application/pdf' },
        ],
        autor: 'Eva',
        criadoEm: '2026-03-04T12:00:00Z',
        id: 'sent',
        mensagem: MESSAGE,
        pessoaId: 'child',
        pessoaNome: 'Ana',
        status: 'pendente',
      },
    ],
  };
  await openAs(ADMINISTRATOR_EMAIL, store);
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(answer)));
  pageAction('openSuggestions')('sent');
  await settledAnswers();
  expect(controlsLike({ data: { file: anyValue } })).toHaveLength(
    answer.sugestoes.flatMap(({ arquivos }) => arquivos).length,
  );
  expect(controlsLike({ inside: { data: { file: anyValue } }, role: 'img' })).toHaveLength(1);
  expect(controlOf('suggestions-foot').textContent).toContain(suggestionsTexts.unknownSender);
  expect(bodyText()).toContain('Beto Lago e Clara do Bosque');
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  press({ data: { statusAction: SuggestionStatus.REFUSED } });
  await send('');
  expect(controlOf('suggestion-note-hint').textContent).toBe(copy.text.failure);
});

test('offers to suggest to who sends, with or without suggestions', async () => {
  const openSuggestion = vi.fn<(id: string | null) => void>();
  for (const store of [memoryStore(), await storeWithSuggestion()]) {
    await openAs(RELATIVE_EMAIL, store);
    registerPageActions({ openSuggestion });
    press({ data: { suggest: anyValue }, inside: 'suggestions-foot' });
    expect(controlOf('suggestions-modal').hidden).toBe(true);
    expect(openSuggestion).toHaveBeenLastCalledWith(null);
  }
  await openAs(ADMINISTRATOR_EMAIL, memoryStore());
  expect(controlOf('suggestions-foot').textContent).toBe('');
});

type ShowText = (text: string) => void;
