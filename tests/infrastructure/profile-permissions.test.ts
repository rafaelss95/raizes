import { expect, test } from 'vitest';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  closedPermissions,
  configurableProfileOrNull,
  hasManagement,
  ownerPermissions,
  permissionsIn,
  permissionsOrNull,
  profilesFrom,
  ReservedReach,
  startProfiles,
} from '#source/infrastructure/profile-permissions';

test('gives each profile its permissions, and nothing to a guest', () => {
  const { administrator, family } = startProfiles;
  expect(permissionsIn(startProfiles, AccessProfile.OWNER)).toStrictEqual(ownerPermissions);
  expect(permissionsIn(startProfiles, AccessProfile.ADMINISTRATOR)).toStrictEqual(administrator);
  expect(permissionsIn(startProfiles, AccessProfile.FAMILY)).toStrictEqual(family);
  expect(permissionsIn(startProfiles, AccessProfile.GUEST)).toStrictEqual(closedPermissions);
  expect(permissionsIn(startProfiles, null)).toStrictEqual(closedPermissions);
  expect([administrator, family].map((each) => hasManagement(each))).toStrictEqual([true, false]);
});

test('lets only two profiles change', () => {
  expect(configurableProfileOrNull(AccessProfile.FAMILY)).toBe(AccessProfile.FAMILY);
  expect(configurableProfileOrNull(AccessProfile.OWNER)).toBeNull();
  expect(configurableProfileOrNull(AccessProfile.GUEST)).toBeNull();
});

test('starts from the usual permissions when what is stored cannot be read', () => {
  expect(profilesFrom(null)).toStrictEqual(startProfiles);
  expect(profilesFrom({ family: { canEdit: true } })).toStrictEqual(startProfiles);
  const family = { ...startProfiles.family, reservedReach: ReservedReach.ALL };
  expect(profilesFrom({ family })).toStrictEqual({ ...startProfiles, family });
});

test('approves nothing without the right to edit', () => {
  const sent = { ...closedPermissions, canReview: true };
  expect(permissionsOrNull(sent)).toStrictEqual(closedPermissions);
  expect(permissionsOrNull({ ...sent, canSend: 'yes' })).toBeNull();
  expect(permissionsOrNull({ ...sent, reservedReach: 'some' })).toBeNull();
});
