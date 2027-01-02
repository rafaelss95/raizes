import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { findPerson } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import {
  parentageProofNames,
  proofNames,
  treeChangesTexts,
} from '#source/client/texts/tree-changes-texts';
import { exampleDates } from '#source/client/tree-changes/written-date';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import {
  choose,
  choosePerson,
  editForm,
  failTwice,
  fieldOf,
  leaveEdit,
  openEditOf,
  openFirst,
  press,
  send,
  startEditScreen,
  write,
} from '#tests/client/tree-changes/fakes/edit-page';
import { treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { answerQuestion } from '#tests/client/windows/discard-answer';
import { answered } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const LIKELY_PARENTS = parentageProofNames[Proof.PROBABLE] ?? '';
const PARENTS_BY_DOCUMENT = parentageProofNames[Proof.DOCUMENT] ?? '';

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(leaveEdit);

function failRequest(): Promise<never> {
  return Promise.reject(new TypeError('The network is down.'));
}

function status(): HTMLElement {
  return screen.getByTestId('status');
}

test('changes the person at once, and takes it back from the notice', async () => {
  await openFirst('grandfather');
  expect(screen.getByRole('dialog', { name: 'Gil Lago Filho' })).toBeInTheDocument();
  write('edit-birth-date', '05/03/1931');
  write('edit-birth-place', 'Porto/SP');
  write('edit-notes', 'One note\n\nAnother note');
  await send();
  expect(findPerson('grandfather')).toMatchObject({
    birth: `05/03/1931, Porto/SP (${treeChangesTexts.toldByFamily})`,
    notes: ['One note', 'Another note'],
  });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(treePageActions.openPerson).toHaveBeenCalledWith('grandfather');
  expect(treePageActions.render).toHaveBeenCalledWith(false);
  const [[, undo] = []] = treePageActions.showNotice.mock.calls;
  await answered(() => undo?.());
  expect(findPerson('grandfather')?.notes).toStrictEqual([]);
});

test('writes a marriage on both people', async () => {
  await openFirst('grandfather');
  write('edit-marriage-date', '1952');
  await choose('edit-marriage-proof', proofNames[Proof.BOOK]);
  await send();
  expect(findPerson('grandfather')?.marriage).toBe('1952');
  expect(findPerson('grandmother')?.marriage).toBe('1952');
});

test('changes the name, the sex, and the proof of the parents', async () => {
  await openFirst('father');
  write('edit-name', 'Beto Vale');
  await choose('edit-sex', treeChangesTexts.untold);
  await choose('edit-parentage', PARENTS_BY_DOCUMENT);
  await answered(() => screen.getByRole('checkbox', { name: treeChangesTexts.dead }).click());
  await send();
  expect(findPerson('father')).toMatchObject({
    isDeceased: true,
    name: 'Beto Vale',
    parentageProof: Proof.DOCUMENT,
  });
  expect(findPerson('father')?.sex).toBeUndefined();
});

test('asks why the parents are probable, and drops the reason when a proof enters', async () => {
  await openFirst('father');
  expect(fieldOf('edit-doubt-reason')).not.toBeVisible();
  await choose('edit-parentage', LIKELY_PARENTS);
  expect(fieldOf('edit-doubt-reason')).toBeVisible();
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.doubtReasonMissing);
  expect(fieldOf('edit-doubt-reason')).toHaveFocus();
  write('edit-doubt-reason', 'Só um indício');
  write('edit-doubt-missing', 'o batismo');
  await send();
  const note = 'Os pais são prováveis. Só um indício. Falta o batismo.';
  expect(findPerson('father')).toMatchObject({ notes: [note], parentageProof: Proof.PROBABLE });
  await openEditOf('father');
  expect(fieldOf('edit-notes')).toHaveValue('');
  expect(fieldOf('edit-doubt-reason')).toHaveValue('Só um indício.');
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.withoutChanges);
  await choose('edit-parentage', PARENTS_BY_DOCUMENT);
  await send();
  expect(findPerson('father')).toMatchObject({ notes: [], parentageProof: Proof.DOCUMENT });
});

test('keeps another note about the parents', async () => {
  await openFirst('father');
  await choose('edit-parentage', LIKELY_PARENTS);
  write('edit-doubt-reason', 'Só um indício.');
  write('edit-notes', 'Os pais moravam no Porto.');
  await send();
  expect(findPerson('father')?.notes).toStrictEqual([
    'Os pais são prováveis. Só um indício.',
    'Os pais moravam no Porto.',
  ]);
});

test('opens the closed part that has the problem', async () => {
  await openFirst('grandfather');
  write('edit-marriage-date', '1952');
  await choose('edit-marriage-proof', proofNames[Proof.PROBABLE]);
  expect(fieldOf('edit-marriage-details')).not.toBeVisible();
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.likelyDetailsMissing);
  expect(fieldOf('edit-marriage-details')).toBeVisible();
  expect(fieldOf('edit-marriage-details')).toHaveFocus();
});

test('says what is wrong before it sends', async () => {
  await openFirst('grandfather');
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.withoutChanges);
  write('edit-birth-date', '31/02/1931');
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.dateProblem(exampleDates));
  write('edit-name', ' ');
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.nameMissing);
  expect(openWindows().has(WindowName.EDIT)).toBe(true);
});

test('keeps the form when the server fails, and sends the same change again', async () => {
  const store = await openFirst('grandfather');
  write('edit-name', 'Gil');
  await expect(failTwice()).resolves.toHaveProperty('size', 1);
  expect(status()).toHaveTextContent(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await send();
  expect(findPerson('grandfather')?.name).toBe('Gil');
});

test('asks before it leaves what was written', async () => {
  await openFirst('grandfather');
  write('edit-name', 'Gil');
  const relativeTab = screen.getByRole('button', { name: treeChangesTexts.tabRelative });
  relativeTab.focus();
  await press(treeChangesTexts.tabRelative);
  await answerQuestion(pageCopy.cancel);
  expect(fieldOf('edit-name')).toHaveValue('Gil');
  await answered(() => closeWindow(WindowName.EDIT));
  await answerQuestion(pageCopy.cancel);
  expect(openWindows().has(WindowName.EDIT)).toBe(true);
  relativeTab.focus();
  await press(treeChangesTexts.tabRelative);
  await answerQuestion(pageCopy.discard);
  expect(fieldOf('edit-name')).toHaveValue('');
  expect(relativeTab).toHaveFocus();
  expect(relativeTab).toHaveAttribute('aria-pressed', 'true');
});

test('forgets the message of a form when another opens', async () => {
  await openFirst('grandfather');
  await send();
  await press(treeChangesTexts.tabRelative);
  expect(status()).toBeEmptyDOMElement();
});

test('shows the history of the person, with undo', async () => {
  await openFirst('grandfather');
  write('edit-name', 'Gil');
  await send();
  await openEditOf('grandfather');
  await press(treeChangesTexts.tabHistory);
  expect(screen.getByRole('dialog')).toHaveTextContent('Gil Lago Filho');
  expect(screen.queryByRole('button', { name: treeChangesTexts.add })).toBeNull();
  await press(new RegExp(`^${treeChangesTexts.undo}`, 'u'));
  expect(findPerson('grandfather')?.name).toBe('Gil Lago Filho');
  expect(screen.getByRole('dialog')).toHaveTextContent(treeChangesTexts.undone);
  await press(/^A ficha de Gil/u);
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('grandfather');
  expect(openWindows().has(WindowName.EDIT)).toBe(false);
});

test('closes for who cannot change the tree', async () => {
  await openFirst('grandfather', RELATIVE_EMAIL);
  expect(openWindows().has(WindowName.EDIT)).toBe(false);
});

test('offers to load again when the role or the history does not come', async () => {
  const store = memoryStore();
  await startEditScreen(ADMINISTRATOR_EMAIL, store);
  vi.stubGlobal('fetch', failRequest);
  await openEditOf('grandfather');
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await press(suggestionsTexts.retry);
  expect(fieldOf('edit-name')).toHaveValue('Gil Lago Filho');
  vi.stubGlobal('fetch', failRequest);
  await press(treeChangesTexts.tabHistory);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await press(suggestionsTexts.retry);
  expect(fieldOf('edit-name')).toHaveValue('Gil Lago Filho');
});

test('asks who to edit when the address names nobody', async () => {
  await startEditScreen(ADMINISTRATOR_EMAIL, memoryStore());
  await answered(() => showWindow(WindowName.EDIT, 'nobody'));
  expect(openWindows().get(WindowName.EDIT)).toBe('');
  expect(editForm()).toBeNull();
  await choosePerson(/^Eva do Bosque/u);
  expect(screen.getByRole('dialog', { name: 'Eva do Bosque' })).toBeInTheDocument();
  expect(openWindows().get(WindowName.EDIT)).toBe('aunt');
});

test('chooses a godparent of the tree, and writes the name of another', async () => {
  await openFirst('grandfather');
  await answered(() => screen.getByText(godparentTexts.godparents).click());
  expect(fieldOf('edit-godparent-2-name')).not.toBeVisible();
  await choose('edit-godparent-1', 'Eva do Bosque');
  await choose('edit-godparent-2', godparentTexts.outsideTree);
  expect(fieldOf('edit-godparent-2-name')).toBeVisible();
  await send();
  expect(status()).toHaveTextContent(godparentTexts.nameMissing);
  write('edit-godparent-2-name', 'Rui Porto');
  await send();
  const godparents = [{ personId: 'aunt' }, { name: 'Rui Porto' }];
  expect(findPerson('grandfather')?.godparents).toStrictEqual(godparents);
  await openEditOf('grandfather');
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.withoutChanges);
  await choose('edit-godparent-1', godparentTexts.nobody);
  await send();
  expect(findPerson('grandfather')?.godparents).toStrictEqual([{ name: 'Rui Porto' }]);
});
