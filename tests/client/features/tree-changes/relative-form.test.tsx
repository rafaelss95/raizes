import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { family } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { contribute } from '#source/client/forms/contribution';
import { relationNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { Relation } from '#source/client/tree-changes/change-types';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  choose,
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
import { answered } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(leaveEdit);

function choiceOf(label: string): HTMLElement | null {
  return screen.queryByRole('combobox', { name: label });
}

function status(): HTMLElement {
  return screen.getByTestId('status');
}

test('opens the form of a new relative from the empty place of a parent', async () => {
  await startEditScreen(ADMINISTRATOR_EMAIL, memoryStore());
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  await answered(() => contribute('grandfather'));
  expect(fieldOf('edit-relation')).toHaveValue(Relation.CHILD);
});

test('sends the same relative again after a failure', async () => {
  await openFirst('grandfather');
  await press(treeChangesTexts.tabRelative);
  write('edit-name', 'Nico Lago');
  await expect(failTwice()).resolves.toHaveProperty('size', 1);
  expect(status()).toHaveTextContent(copy.text.failure);
});

test('asks for the sex of a parent who has no other child', async () => {
  await openFirst('companion');
  await choose('edit-sex', treeChangesTexts.untold);
  await send();
  await openEditOf('companion');
  await press(treeChangesTexts.tabRelative);
  write('edit-name', 'Nico Lago');
  await choose('edit-other-parent', treeChangesTexts.unknown);
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.parentSexMissing);
});

test('shows only the fields of the relation', async () => {
  await openFirst('grandfather');
  await press(treeChangesTexts.tabRelative);
  expect(choiceOf(treeChangesTexts.otherParent)).not.toBeNull();
  await choose('edit-parentage', 'Provável');
  expect(fieldOf('edit-doubt-reason')).toBeVisible();
  await choose('edit-relation', relationNames[Relation.SPOUSE]);
  expect(choiceOf(treeChangesTexts.otherParent)).toBeNull();
  expect(choiceOf(treeChangesTexts.parentage)).toBeNull();
  expect(fieldOf('edit-doubt-reason')).not.toBeVisible();
  await choose('edit-relation', relationNames[Relation.FATHER]);
  expect(choiceOf(treeChangesTexts.sex)).toBeNull();
  expect(fieldOf('edit-doubt-reason')).toBeVisible();
});

test('adds a relative', async () => {
  await openFirst('grandfather');
  await press(treeChangesTexts.tabRelative);
  await send();
  expect(status()).toHaveTextContent(treeChangesTexts.nameMissing);
  write('edit-name', 'Nico Lago');
  await choose('edit-sex', treeChangesTexts.sexes[Sex.MALE]);
  write('edit-death-date', '1990');
  expect(fieldOf('edit-other-parent')).toHaveValue('grandmother');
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
