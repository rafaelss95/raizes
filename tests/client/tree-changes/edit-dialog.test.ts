import { beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import { pageAction } from '#source/client/app/page-actions';
import { startDiscardConfirmation } from '#source/client/dialogs/discard-confirmation';
import { family, findPerson } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { contribute } from '#source/client/forms/contribution';
import { startSuggestions } from '#source/client/suggestions/suggestions-dialog';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { startEdit } from '#source/client/tree-changes/edit-dialog';
import { exampleDates } from '#source/client/tree-changes/written-date';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue, holderLike } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

beforeEach(() => {
  vi.clearAllMocks();
});

async function approve(suggestion: object, store = memoryStore()): Promise<MemoryStore> {
  await sendSuggestion(store, { autor: 'Eva', ...suggestion });
  start(ADMINISTRATOR_EMAIL, store);
  pageAction('openSuggestions')();
  await settledAnswers();
  press({ data: { suggestion: anyValue } });
  press({ data: { statusAction: 'aprovada' } });
  return store;
}

function choose(name: string, value: string): void {
  const field = controlOf(name);
  field.value = value;
  field.fire('change');
}

async function failTwice(): Promise<ReadonlySet<unknown>> {
  const sent: unknown[] = [];
  vi.stubGlobal('fetch', (_path: string, { body }: RequestInit) => {
    sent.push(body);
    return Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 }));
  });
  await send();
  await send();
  return new Set(sent);
}

async function open(id: string, email = ADMINISTRATOR_EMAIL): Promise<void> {
  start(email, memoryStore());
  pageAction('openEdit')(id);
  await settledAnswers();
}

async function send(): Promise<void> {
  controlOf('edit-form').requestSubmit();
  await settledAnswers();
}

function start(email: string, store: MemoryStore): void {
  showTreePage(email, store);
  startDiscardConfirmation();
  startSuggestions();
  startEdit();
}

function statusText(): string {
  return controlOf('edit-status').textContent;
}

function write(name: string, value: string): void {
  controlOf(name).value = value;
}

test('opens the form of a new relative from the empty place of a parent', async () => {
  start(ADMINISTRATOR_EMAIL, memoryStore());
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  contribute('grandfather');
  await settledAnswers();
  expect(controlOf('edit-relation').value).not.toBe('');
});

test('changes the person at once, and takes it back from the notice', async () => {
  await open('grandfather');
  expect(controlOf('edit-head').textContent).toContain('Gil Lago Filho');
  write('edit-birth-date', '05/03/1931');
  write('edit-birth-place', 'Porto/SP');
  write('edit-notes', 'One note\n\nAnother note');
  await send();
  expect(findPerson('grandfather')).toMatchObject({
    birth: `05/03/1931, Porto/SP (${treeChangesTexts.toldByFamily})`,
    notes: ['One note', 'Another note'],
  });
  expect(controlOf('edit-modal').hidden).toBe(true);
  expect(treePageActions.openPerson).toHaveBeenCalledWith('grandfather');
  expect(treePageActions.render).toHaveBeenCalledWith(false);
  const [[, undo] = []] = treePageActions.showNotice.mock.calls;
  undo?.();
  await settledAnswers();
  expect(findPerson('grandfather')?.notes).toStrictEqual([]);
});

test('writes a marriage on both people', async () => {
  await open('grandfather');
  write('edit-marriage-date', '1952');
  write('edit-marriage-proof', Proof.BOOK);
  await send();
  expect(findPerson('grandfather')?.marriage).toBe('1952');
  expect(findPerson('grandmother')?.marriage).toBe('1952');
});

test('changes the name, the sex, and the proof of the parents', async () => {
  await open('father');
  write('edit-name', 'Beto Vale');
  write('edit-sex', '');
  write('edit-parentage', Proof.DOCUMENT);
  Object.assign(controlOf('edit-deceased'), { checked: true });
  await send();
  expect(findPerson('father')).toMatchObject({
    isDeceased: true,
    name: 'Beto Vale',
    parentageProof: Proof.DOCUMENT,
  });
  expect(findPerson('father')?.sex).toBeUndefined();
});

test('asks why the parents are probable, and drops the reason when a proof enters', async () => {
  await open('father');
  expect(controlOf('edit-doubt').hidden).toBe(true);
  choose('edit-parentage', Proof.PROBABLE);
  expect(controlOf('edit-doubt').hidden).toBe(false);
  await send();
  expect(statusText()).toBe(treeChangesTexts.doubtReasonMissing);
  write('edit-doubt-reason', 'Só um indício');
  write('edit-doubt-missing', 'o batismo');
  await send();
  const note = 'Os pais são prováveis. Só um indício. Falta o batismo.';
  expect(findPerson('father')).toMatchObject({ notes: [note], parentageProof: Proof.PROBABLE });
  pageAction('openEdit')('father');
  await settledAnswers();
  expect(controlOf('edit-notes').value).toBe('');
  expect(controlOf('edit-doubt-reason').value).toBe('Só um indício.');
  await send();
  expect(statusText()).toBe(treeChangesTexts.withoutChanges);
  choose('edit-parentage', Proof.DOCUMENT);
  await send();
  expect(findPerson('father')).toMatchObject({ notes: [], parentageProof: Proof.DOCUMENT });
});

test('keeps another note about the parents', async () => {
  await open('father');
  choose('edit-parentage', Proof.PROBABLE);
  write('edit-doubt-reason', 'Só um indício.');
  write('edit-notes', 'Os pais moravam no Porto.');
  await send();
  expect(findPerson('father')?.notes).toStrictEqual([
    'Os pais são prováveis. Só um indício.',
    'Os pais moravam no Porto.',
  ]);
});

test('asks why a date is probable', async () => {
  await open('grandfather');
  write('edit-marriage-date', '1952');
  write('edit-marriage-proof', Proof.PROBABLE);
  await send();
  expect(statusText()).toBe(treeChangesTexts.likelyDetailsMissing);
});

test('says what is wrong before it sends', async () => {
  await open('grandfather');
  await send();
  expect(statusText()).toBe(treeChangesTexts.withoutChanges);
  write('edit-birth-date', '31/02/1931');
  await send();
  expect(statusText()).toBe(treeChangesTexts.dateProblem(exampleDates));
  write('edit-name', ' ');
  await send();
  expect(statusText()).toBe(treeChangesTexts.nameMissing);
  expect(controlOf('edit-modal').hidden).toBe(false);
});

test('keeps the form when the server fails, and sends the same change again', async () => {
  const store = memoryStore();
  start(ADMINISTRATOR_EMAIL, store);
  pageAction('openEdit')('grandfather');
  await settledAnswers();
  write('edit-name', 'Gil');
  await expect(failTwice()).resolves.toHaveProperty('size', 1);
  expect(statusText()).toBe(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await send();
  expect(findPerson('grandfather')?.name).toBe('Gil');
});

test('sends the same relative again after a failure', async () => {
  await open('grandfather');
  press({ data: { tab: 'relative' } });
  write('edit-name', 'Nico Lago');
  await expect(failTwice()).resolves.toHaveProperty('size', 1);
  expect(statusText()).toBe(copy.text.failure);
});

test('asks for the sex of a parent who has no other child', async () => {
  await open('companion');
  write('edit-sex', '');
  await send();
  pageAction('openEdit')('companion');
  await settledAnswers();
  press({ data: { tab: 'relative' } });
  write('edit-name', 'Nico Lago');
  write('edit-other-parent', '');
  await send();
  expect(statusText()).toBe(treeChangesTexts.parentSexMissing);
});

test('adds a relative and shows only the fields of the relation', async () => {
  await open('grandfather');
  press({ data: { tab: 'relative' } });
  const other = holderLike({ data: { relations: anyValue } }, controlOf('edit-other-parent'));
  expect(other?.hidden).toBe(false);
  choose('edit-relation', 'spouse');
  expect(other?.hidden).toBe(true);
  choose('edit-relation', 'child');
  await send();
  expect(statusText()).toBe(treeChangesTexts.nameMissing);
  write('edit-name', 'Nico Lago');
  write('edit-sex', Sex.MALE);
  write('edit-death-date', '1990');
  write('edit-other-parent', 'grandmother');
  await send();
  const added = family().people.find(({ name }) => name === 'Nico Lago');
  expect(added).toMatchObject({
    father: 'grandfather',
    isDeceased: true,
    mother: 'grandmother',
    parentageProof: Proof.FAMILY,
    sex: Sex.MALE,
  });
  expect(treePageActions.openPerson).toHaveBeenCalledWith(added?.id);
});

test('asks before it leaves what was written', async () => {
  await open('grandfather');
  write('edit-name', 'Gil');
  press({ data: { tab: 'relative' } });
  expect(controlOf('confirm-modal').hidden).toBe(false);
  controlOf('confirm-keep').click();
  expect(controlOf('edit-name').value).toBe('Gil');
  controlOf('edit-close').click();
  controlOf('confirm-discard').click();
  expect(controlOf('edit-modal').hidden).toBe(true);
});

test('shows the history of the person, with undo', async () => {
  await open('grandfather');
  write('edit-name', 'Gil');
  await send();
  pageAction('openEdit')('grandfather');
  await settledAnswers();
  press({ data: { tab: 'history' } });
  await settledAnswers();
  expect(controlOf('edit-body').textContent).toContain('Gil Lago Filho');
  press({ data: { change: anyValue } });
  await settledAnswers();
  expect(findPerson('grandfather')?.name).toBe('Gil Lago Filho');
  expect(controlOf('edit-body').textContent).toContain(treeChangesTexts.undone);
});

test('closes for who cannot change the tree', async () => {
  await open('grandfather', RELATIVE_EMAIL);
  expect(controlOf('edit-modal').hidden).toBe(true);
});

test('offers to load again when the role does not come', async () => {
  const store = memoryStore();
  start(ADMINISTRATOR_EMAIL, store);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  pageAction('openEdit')('grandfather');
  await settledAnswers();
  serveWorker(ADMINISTRATOR_EMAIL, store);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  expect(controlOf('edit-name').value).toBe('Gil Lago Filho');
});

test('approves a suggestion with its words already in the notes', async () => {
  await approve({ mensagem: 'He was tall.', pessoaId: 'grandfather', tipo: 'pessoa' });
  write('edit-notes', controlOf('edit-notes').textContent);
  await send();
  expect(findPerson('grandfather')?.notes).toStrictEqual(['He was tall. (informado por Eva)']);
});

test('asks who a general suggestion is about', async () => {
  await approve({ mensagem: 'A cousin is missing.', tipo: 'geral' });
  expect(controlsLike({ data: { element: 'edit-form' } })).toHaveLength(0);
  choose('edit-person', 'aunt');
  expect(controlOf('edit-head').textContent).toContain('Eva do Bosque');
  expect(controlsLike({ data: { element: 'edit-relation' } })).toHaveLength(1);
});

test('goes back to the suggestion', async () => {
  await approve({ mensagem: 'He was tall.', pessoaId: 'grandfather', tipo: 'pessoa' });
  controlLike({ data: { back: anyValue }, inside: 'edit-head' }).fire('click');
  await settledAnswers();
  expect(controlOf('edit-modal').hidden).toBe(true);
  expect(controlOf('suggestions-body').textContent).toContain('He was tall.');
});

test('takes the hypothesis out of the list when its answer enters the tree', async () => {
  await approve({
    acao: 'aprovar',
    hipoteseId: 'outside',
    hipoteseTitulo: 'Is Gil a cousin?',
    mensagem: 'Yes, he is.',
    tipo: 'hipotese',
  });
  expect(controlOf('edit-head').textContent).toContain('Gil Lago Filho');
  write('edit-notes', 'He is.');
  Object.assign(controlOf('edit-hypothesis'), { checked: true });
  await send();
  expect(family().hypotheses.map(({ id }) => id)).toStrictEqual(['inside']);
});

test('discards a hypothesis without opening the person', async () => {
  await approve({
    acao: 'descartar',
    hipoteseId: 'inside',
    hipoteseTitulo: 'Born in 1930',
    mensagem: 'No.',
    tipo: 'hipotese',
  });
  expect(controlOf('suggestion-note-hint').textContent).toBe(treeChangesTexts.hypothesisHint);
  controlOf('suggestion-note-form').requestSubmit();
  await settledAnswers();
  expect(family().hypotheses.map(({ id }) => id)).toStrictEqual(['outside']);
  expect(controlOf('edit-modal').hidden).toBe(true);
});

test('chooses a godparent of the tree, and writes the name of another', async () => {
  await open('grandfather');
  const slot = holderLike({ data: { godparent: anyValue } }, controlOf('edit-godparent-2-name'));
  expect(slot?.hidden).toBe(true);
  choose('edit-godparent-1', 'aunt');
  choose('edit-godparent-2', 'outside-tree');
  expect(slot?.hidden).toBe(false);
  await send();
  expect(statusText()).toBe(godparentTexts.nameMissing);
  write('edit-godparent-2-name', 'Rui Porto');
  await send();
  const godparents = [{ personId: 'aunt' }, { name: 'Rui Porto' }];
  expect(findPerson('grandfather')?.godparents).toStrictEqual(godparents);
  pageAction('openEdit')('grandfather');
  await settledAnswers();
  await send();
  expect(statusText()).toBe(treeChangesTexts.withoutChanges);
  choose('edit-godparent-1', '');
  await send();
  expect(findPerson('grandfather')?.godparents).toStrictEqual([{ name: 'Rui Porto' }]);
});

test('puts the answer to a question in its place, with who told it', async () => {
  await approve({
    lembrancaId: 'wedding:father+mother',
    mensagem: '1968',
    pessoaId: 'grandfather',
    pessoaNome: 'Asked',
    tipo: 'pessoa',
  });
  expect(controlOf('edit-body').textContent).toContain('Asked');
  expect(controlOf('edit-marriage-date').value).toBe('1968');
  expect(controlOf('edit-marriage-proof').value).toBe(Proof.FAMILY);
});

test('opens a parent that someone remembered as a new relative', async () => {
  await approve({
    lembrancaId: 'parents:grandfather',
    mensagem: 'Pai: Ivo Lago',
    pessoaId: 'grandfather',
    tipo: 'pessoa',
  });
  expect(controlOf('edit-name').value).toBe('Ivo Lago');
  expect(controlOf('edit-relation').value).toBe('father');
});
