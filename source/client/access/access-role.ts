import type { Permissions } from '#source/infrastructure/profile-permissions';
import { currentViewerId } from '#source/client/app/viewer';
import { managedBranches } from '#source/client/family/person-scope';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';

const state: RoleState = {
  branches: [],
  isSoleAdministrator: false,
  permissions: startProfiles[AccessProfile.FAMILY],
  preview: null,
  profile: AccessProfile.FAMILY,
};

export function actingPersonId(): string | null {
  return state.preview?.personId ?? currentViewerId();
}

export function actingScope(): ReadonlyArray<string> {
  const { branches } = state.preview ?? state;
  return managedBranches({ branches, personId: actingPersonId() });
}

export function currentPermissions(): Permissions {
  return state.preview?.permissions ?? state.permissions;
}

export function currentPreview(): ProfilePreview | null {
  return state.preview;
}

export function currentProfile(): AccessProfile {
  return state.preview?.profile ?? state.profile;
}

export function isSoleAdministrator(): boolean {
  return state.isSoleAdministrator;
}

export function setAccessRole(role: AccessRole): void {
  Object.assign(state, role);
}

export function setPreview(preview: ProfilePreview | null): void {
  state.preview = preview;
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
