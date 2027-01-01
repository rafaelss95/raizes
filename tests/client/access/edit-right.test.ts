import { beforeEach, expect, test } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { canEditPerson } from '#source/client/access/edit-right';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { roleAs } from '#tests/support/access-role';
import { sampleFamily } from '#tests/support/sample-family';

function rights(profile: AccessProfile): ReadonlyArray<boolean> {
  setAccessRole(roleAs(profile));
  return ['grandfather', 'aunt', null].map((id) => canEditPerson(id));
}

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer('father');
});

test('lets an administrator edit only the own branch', () => {
  expect(rights(AccessProfile.FAMILY)).toStrictEqual([false, false, false]);
  expect(rights(AccessProfile.ADMINISTRATOR)).toStrictEqual([true, false, false]);
  expect(rights(AccessProfile.OWNER)).toStrictEqual([true, true, true]);
  setViewer(null);
  expect(rights(AccessProfile.ADMINISTRATOR)).toStrictEqual([false, false, false]);
});

test('edits the chosen branches in the place of the own one', () => {
  setAccessRole({ ...roleAs(AccessProfile.ADMINISTRATOR), branches: ['bosque'] });
  expect(['grandfather', 'aunt'].map((id) => canEditPerson(id))).toStrictEqual([false, true]);
});
