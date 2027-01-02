import { expect, test } from 'vitest';
import type { TreeChange } from '#source/client/tree-changes/change-types';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { ChangeKind, Relation } from '#source/client/tree-changes/change-types';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { askSite, linkedStore } from '#tests/support/member-site';
import { memoryStore } from '#tests/support/memory-store';
import { addition, addedPerson, birthEdit, editOf } from '#tests/support/tree-entries';
import {
  ADMINISTRATOR_EMAIL,
  listAt,
  RELATIVE_EMAIL,
  sendSuggestion,
} from '#tests/support/worker-calls';

const CHANGES_PATH = '/api/tree-changes';
const NORTH_ID = '00000001';
const SOUTH_ID = '00000002';
const EMAIL_PATH = `/api/access-emails/${RELATIVE_EMAIL}`;
const southEdit = editOf(
  'mother',
  { facts: {}, name: 'Clara' },
  { facts: {}, name: 'Clara Bosque' },
);

function clue(hypothesisId: string): TreeChange {
  return { hypothesisId, kind: ChangeKind.HYPOTHESIS, title: '' };
}

function save(
  store: MemoryStore,
  id: string,
  change: TreeChange,
  email = RELATIVE_EMAIL,
): Promise<WorkerAnswer> {
  const body = { change, id, suggestionId: '' };
  return askSite(store, CHANGES_PATH, { body, email, method: 'POST' });
}

function mark(store: MemoryStore, id: string, isUndone = true): Promise<WorkerAnswer> {
  return askSite(store, `${CHANGES_PATH}/${id}`, { body: { isUndone }, method: 'PATCH' });
}

function changeRole(store: MemoryStore, profile: unknown): Promise<WorkerAnswer> {
  const body = { profile };
  return askSite(store, EMAIL_PATH, { body, email: ADMINISTRATOR_EMAIL, method: 'PATCH' });
}

function chooseBranches(
  store: MemoryStore,
  branches: unknown,
  email = ADMINISTRATOR_EMAIL,
): Promise<WorkerAnswer> {
  return askSite(store, EMAIL_PATH, { body: { branches }, email, method: 'PATCH' });
}

test('gives and takes the role, only to family linked to a person', async () => {
  const alone = await changeRole(memoryStore(), AccessProfile.ADMINISTRATOR);
  expect(alone.text).toContain(copy.access.administratorNeedsPerson);
  const store = linkedStore('aunt');
  const given = await changeRole(store, AccessProfile.ADMINISTRATOR);
  expect(given.response.status).toBe(HttpStatus.SUCCESS);
  const role = await askSite(store, '/api/access');
  expect(role.body).toMatchObject({ profile: AccessProfile.ADMINISTRATOR });
  const invalid = await changeRole(store, AccessProfile.OWNER);
  expect(invalid.response.status).toBe(HttpStatus.BAD_REQUEST);
  await changeRole(store, AccessProfile.FAMILY);
  const after = await askSite(store, '/api/access');
  expect(after.body).toMatchObject({ profile: AccessProfile.FAMILY });
});

test('keeps the person of an administrator, and takes both from a guest', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const unlinked = await askSite(store, EMAIL_PATH, {
    body: { personId: null },
    email: ADMINISTRATOR_EMAIL,
    method: 'PATCH',
  });
  expect(unlinked.text).toContain(copy.access.administratorKeepsPerson);
  await askSite(store, EMAIL_PATH, {
    body: { dayCount: 1, profile: AccessProfile.GUEST },
    email: ADMINISTRATOR_EMAIL,
    method: 'PATCH',
  });
  const role = await askSite(store, '/api/access');
  expect(role.body).toMatchObject({ personId: null, profile: AccessProfile.GUEST });
});

test('keeps the access to the system for the owner', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const list = await askSite(store, '/api/access-emails');
  const role = await askSite(store, EMAIL_PATH, {
    body: { profile: AccessProfile.ADMINISTRATOR },
    method: 'PATCH',
  });
  expect(list.response.ok).toBe(false);
  expect(role.response.ok).toBe(false);
  const owner = await askSite(store, `/api/access-emails/${ADMINISTRATOR_EMAIL}`, {
    body: { profile: AccessProfile.FAMILY },
    email: ADMINISTRATOR_EMAIL,
    method: 'PATCH',
  });
  expect(owner.text).toContain(copy.access.ownerKeepsProfile);
});

test('changes only the own branch', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const own = await save(store, NORTH_ID, birthEdit);
  const other = await save(store, SOUTH_ID, southEdit);
  const relative = await save(linkedStore('aunt'), NORTH_ID, birthEdit);
  expect(own.response.status).toBe(HttpStatus.SUCCESS);
  expect(listAt(own.body, 'active')).toHaveLength(1);
  expect(other.text).toContain(copy.access.otherBranch);
  expect(relative.response.ok).toBe(false);
});

test('reaches a person added next to the own branch, and only whole clues', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  await save(store, NORTH_ID, addition(Relation.CHILD), ADMINISTRATOR_EMAIL);
  const added = await save(
    store,
    SOUTH_ID,
    editOf(addedPerson.id, { facts: {} }, { facts: {}, name: 'Nico' }),
  );
  const own = await save(store, '00000003', clue('guess'));
  const mixed = await save(store, '00000004', clue('mixed'));
  expect(added.response.status).toBe(HttpStatus.SUCCESS);
  expect(own.response.status).toBe(HttpStatus.SUCCESS);
  expect(mixed.response.status).toBe(HttpStatus.FORBIDDEN);
});

test('shows the history of the own branch, and undoes only the own changes', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  await save(store, NORTH_ID, birthEdit, ADMINISTRATOR_EMAIL);
  await save(store, SOUTH_ID, southEdit, ADMINISTRATOR_EMAIL);
  await save(store, '00000003', birthEdit);
  const { body, text } = await askSite(store, '/api/tree-history');
  expect(listAt(body, 'entries').map((entry) => valueAt(entry, 'id'))).toStrictEqual([
    NORTH_ID,
    '00000003',
  ]);
  expect(text).not.toContain(ADMINISTRATOR_EMAIL);
  const other = await mark(store, NORTH_ID);
  const own = await mark(store, '00000003');
  expect(other.text).toContain(copy.text.treeChangeOfAnother);
  expect(own.response.status).toBe(HttpStatus.SUCCESS);
});

test('hears and sees only the suggestions about the own branch', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  for (const pessoaId of ['father', 'mother']) {
    await sendSuggestion(
      store,
      { acao: 'corrigir', autor: 'Eva', mensagem: `About ${pessoaId}`, pessoaId, pessoaNome: 'X' },
      ADMINISTRATOR_EMAIL,
    );
  }
  const news = await askSite(store, '/api/notifications');
  const list = await askSite(store, '/api/sugestoes');
  for (const { text } of [news, list]) {
    expect(text).toContain('About father');
    expect(text).not.toContain('About mother');
  }
});

test('reaches the chosen branches in the place of the own one, until the profile changes', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const chosen = await chooseBranches(store, ['south']);
  const north = await save(store, NORTH_ID, birthEdit);
  const south = await save(store, SOUTH_ID, southEdit);
  const role = await askSite(store, '/api/access');
  expect(chosen.body).toMatchObject({ branches: ['south'] });
  expect(north.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(south.response.status).toBe(HttpStatus.SUCCESS);
  expect(role.body).toMatchObject({ branches: ['south'] });
  await chooseBranches(store, []);
  const again = await save(store, '00000003', birthEdit);
  expect(again.response.status).toBe(HttpStatus.SUCCESS);
  await chooseBranches(store, ['south']);
  await changeRole(store, AccessProfile.FAMILY);
  await changeRole(store, AccessProfile.ADMINISTRATOR);
  const after = await askSite(store, '/api/access');
  expect(after.body).toMatchObject({ branches: [] });
});

test('refuses an unknown branch, a family profile, and who is not the owner', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const answers = await Promise.all([
    chooseBranches(store, ['east']),
    chooseBranches(store, 'south'),
    chooseBranches(linkedStore('aunt'), ['south']),
    chooseBranches(store, ['south'], RELATIVE_EMAIL),
  ]);
  expect(answers.map(({ response }) => response.ok)).toStrictEqual([false, false, false, false]);
});
