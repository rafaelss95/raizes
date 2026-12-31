import { beforeEach, expect, test } from 'vitest';
import { setAdministratorRole } from '#source/client/access/admin-badge';
import { canEditPerson } from '#source/client/access/edit-right';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { sampleFamily } from '#tests/support/sample-family';

function rights(isAdministrator: boolean, isOwner = false): ReadonlyArray<boolean> {
  setAdministratorRole({ isAdministrator, isOwner, isSole: false });
  return ['grandfather', 'aunt', null].map((id) => canEditPerson(id));
}

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer('father');
});

test('lets an administrator edit only the own branch', () => {
  expect(rights(false)).toStrictEqual([false, false, false]);
  expect(rights(true)).toStrictEqual([true, false, false]);
  expect(rights(true, true)).toStrictEqual([true, true, true]);
  setViewer(null);
  expect(rights(true)).toStrictEqual([false, false, false]);
});
