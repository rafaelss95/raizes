import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { family, findPerson } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { doneText, suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { Relation } from '#source/client/tree-changes/change-types';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { SuggestionStatus } from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import {
  approveSuggestion,
  choosePerson,
  editForm,
  fieldOf,
  leaveEdit,
  press,
  send,
  write,
} from '#tests/client/tree-changes/fakes/edit-page';
import { treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const tallNote = { mensagem: 'He was tall.', pessoaId: 'grandfather', tipo: 'pessoa' };
const openSuggestions = vi.fn<(id?: string) => void>();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(leaveEdit);

test('approves a suggestion with its words already in the notes', async () => {
  await approveSuggestion(tallNote);
  await send();
  expect(findPerson('grandfather')?.notes).toStrictEqual(['He was tall. (informado por Eva)']);
});

test('asks who a general suggestion is about', async () => {
  await approveSuggestion({ mensagem: 'A cousin is missing.', tipo: 'geral' });
  expect(editForm()).toBeNull();
  await choosePerson(/^Eva do Bosque/u);
  expect(screen.getByRole('dialog', { name: 'Eva do Bosque' })).toHaveTextContent(
    'A cousin is missing.',
  );
  expect(fieldOf('edit-relation')).toHaveValue(Relation.CHILD);
});

test('approves alone, before and after someone is chosen', async () => {
  const store = await approveSuggestion({ mensagem: 'A cousin is missing.', tipo: 'geral' });
  registerPageActions({ openSuggestions });
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: HttpStatus.FAILURE })),
  );
  await press(treeChangesTexts.approveOnly);
  expect(screen.getByTestId('status')).toHaveTextContent(copy.text.failure);
  expect(openWindows().has(WindowName.EDIT)).toBe(true);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await press(treeChangesTexts.approveOnly);
  expect(openWindows().has(WindowName.EDIT)).toBe(false);
  expect(treePageActions.showToast).toHaveBeenCalledWith(doneText(SuggestionStatus.APPROVED));
  expect(openSuggestions).toHaveBeenCalledExactlyOnceWith();
});

test('goes back to the suggestion', async () => {
  await approveSuggestion(tallNote);
  registerPageActions({ openSuggestions });
  await press(suggestionsTexts.back);
  expect(openWindows().has(WindowName.EDIT)).toBe(false);
  expect(openSuggestions).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/./u));
});

test('takes the hypothesis out of the list when its answer enters the tree', async () => {
  await approveSuggestion({
    acao: 'aprovar',
    hipoteseId: 'outside',
    hipoteseTitulo: 'Is Gil a cousin?',
    mensagem: 'Yes, he is.',
    tipo: 'hipotese',
  });
  expect(screen.getByRole('dialog', { name: 'Gil Lago Filho' })).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: treeChangesTexts.hypothesisClose })).toBeChecked();
  write('edit-notes', 'He is.');
  await send();
  expect(family().hypotheses.map(({ id }) => id)).toStrictEqual(['inside']);
});

test('puts the answer to a question in its place, with who told it', async () => {
  await approveSuggestion({
    lembrancaId: 'wedding:father+mother',
    mensagem: '1968',
    pessoaId: 'grandfather',
    pessoaNome: 'Asked',
    tipo: 'pessoa',
  });
  expect(screen.getByRole('dialog')).toHaveTextContent('Asked');
  expect(fieldOf('edit-marriage-date')).toHaveValue('1968');
  expect(fieldOf('edit-marriage-date')).toBeVisible();
  expect(fieldOf('edit-marriage-proof')).toHaveValue(Proof.FAMILY);
});

test('opens a parent that someone remembered as a new relative', async () => {
  await approveSuggestion({
    lembrancaId: 'parents:grandfather',
    mensagem: 'Pai: Ivo Lago',
    pessoaId: 'grandfather',
    tipo: 'pessoa',
  });
  expect(fieldOf('edit-name')).toHaveValue('Ivo Lago');
  expect(fieldOf('edit-relation')).toHaveValue(Relation.FATHER);
});
