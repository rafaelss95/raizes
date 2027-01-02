import type { Permissions } from '#source/infrastructure/profile-permissions';
import { Store } from '#source/client/app/store';
import { currentViewerId } from '#source/client/app/viewer';
import { managedBranches } from '#source/client/family/person-scope';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';

export const roleStore = new Store<RoleState>({
  branches: [],
  isSoleAdministrator: false,
  permissions: startProfiles[AccessProfile.FAMILY],
  preview: null,
  profile: AccessProfile.FAMILY,
});

export function actingPersonId(): string | null {
  return roleStore.current().preview?.personId ?? currentViewerId();
}

export function actingScope(): ReadonlyArray<string> {
  const state = roleStore.current();
  const { branches } = state.preview ?? state;
  return managedBranches({ branches, personId: actingPersonId() });
}

export function currentPermissions(): Permissions {
  const { permissions, preview } = roleStore.current();
  return preview?.permissions ?? permissions;
}

export function currentPreview(): ProfilePreview | null {
  return roleStore.current().preview;
}

export function currentProfile(): AccessProfile {
  const { preview, profile } = roleStore.current();
  return preview?.profile ?? profile;
}

export function isSoleAdministrator(): boolean {
  return roleStore.current().isSoleAdministrator;
}

export function setAccessRole(role: AccessRole): void {
  roleStore.change({ ...roleStore.current(), ...role });
}

export function setPreview(preview: ProfilePreview | null): void {
  roleStore.change({ ...roleStore.current(), preview });
}

export type AccessRole = {
  branches: ReadonlyArray<string>;
  isSoleAdministrator: boolean;
  permissions: Permissions;
  profile: AccessProfile;
};

export type ProfilePreview = {
  branches: ReadonlyArray<string>;
  permissions: Permissions;
  personId: string | null;
  profile: AccessProfile;
};

type RoleState = AccessRole & ShownPreview;

type ShownPreview = { preview: ProfilePreview | null };
