import { afterEach, expect, test } from 'vitest';
import {
  actingPersonId,
  currentPermissions,
  currentProfile,
  setAccessRole,
  setPreview,
} from '#source/client/access/access-role';
import { setViewer } from '#source/client/app/viewer';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { closedPermissions, ownerPermissions } from '#source/infrastructure/profile-permissions';
import { roleAs } from '#tests/support/access-role';

afterEach(() => {
  setPreview(null);
  setViewer(null);
  setAccessRole(roleAs(AccessProfile.FAMILY));
});

test('acts as the previewed profile, and as the owner again after it', () => {
  setAccessRole(roleAs(AccessProfile.OWNER));
  setViewer('child');
  setPreview({
    branches: [],
    permissions: closedPermissions,
    personId: 'aunt',
    profile: AccessProfile.FAMILY,
  });
  expect(currentProfile()).toBe(AccessProfile.FAMILY);
  expect(currentPermissions()).toBe(closedPermissions);
  expect(actingPersonId()).toBe('aunt');
  setPreview(null);
  expect(currentProfile()).toBe(AccessProfile.OWNER);
  expect(currentPermissions()).toStrictEqual(ownerPermissions);
  expect(actingPersonId()).toBe('child');
});
