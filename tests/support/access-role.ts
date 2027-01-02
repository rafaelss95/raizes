import type { AccessRole } from '#source/client/access/access-role';
import type { AccessProfile } from '#source/infrastructure/access-profile';
import { permissionsIn, startProfiles } from '#source/infrastructure/profile-permissions';

export function roleAs(profile: AccessProfile, isSoleAdministrator = false): AccessRole {
  return {
    branches: [],
    isSoleAdministrator,
    permissions: permissionsIn(startProfiles, profile),
    profile,
  };
}
