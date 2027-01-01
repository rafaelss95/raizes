import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { Permissions } from '#source/infrastructure/profile-permissions';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { branchReach } from '#source/infrastructure/branch-reach';
import { lockedIdsFor } from '#source/infrastructure/documents';
import { isOwner, ownersOf } from '#source/infrastructure/owners';
import { peopleOfChange } from '#source/infrastructure/people-of-change';
import { hasManagement, ownerPermissions } from '#source/infrastructure/profile-permissions';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { accessProfileOf, permissionsOf } from '#source/infrastructure/stored-profiles';
import { KeyPrefix, wireFields } from '#source/infrastructure/wire-format';

export async function administratorOf(
  environment: Environment,
  email: string,
): Promise<Administrator | null> {
  if (isOwner(environment, email)) {
    return ownerRights(email);
  }
  const [permissions, profile] = await Promise.all([
    permissionsOf(environment, email),
    accessProfileOf(environment, email),
  ]);
  return profile != null && hasManagement(permissions)
    ? { email, permissions, profile, reaches: await reachOf(environment, email) }
    : null;
}

export async function isOwnerAlone(environment: Environment): Promise<boolean> {
  const keys = await storedKeys(environment, KeyPrefix.ACCESS);
  const others = keys.flatMap(({ name }) => {
    const email = name.slice(KeyPrefix.ACCESS.length);
    return isOwner(environment, email) ? [] : [email];
  });
  const rights = await Promise.all(others.map((email) => permissionsOf(environment, email)));
  return (
    ownersOf(environment).length === 1 && !rights.some((permissions) => hasManagement(permissions))
  );
}

export function ownerRights(email: string): Administrator {
  return {
    email,
    permissions: ownerPermissions,
    profile: AccessProfile.OWNER,
    reaches: () => true,
  };
}

export function reachesEntry({ reaches }: Administrator, { change }: TreeEntry): boolean {
  return peopleOfChange(change).some((id) => reaches(id));
}

export function reachesSuggestion(
  { reaches }: Administrator,
  { suggestion }: StoredSuggestion,
): boolean {
  const { documentId, hypothesisId, personId } = wireFields;
  const subject = [documentId, hypothesisId, personId]
    .map((field) => suggestion[field])
    .find((id) => typeof id === 'string' && id.length > 0);
  return reaches(typeof subject === 'string' ? subject : '');
}

async function reachOf(environment: Environment, email: string): Promise<Administrator['reaches']> {
  const [{ isNear, peopleOf }, lockedIds] = await Promise.all([
    branchReach(environment, email),
    lockedIdsFor(environment, email),
  ]);
  return (id) => {
    const people = peopleOf(id);
    if (lockedIds.has(id)) {
      return false;
    }
    return people.length === 0 ? isNear(id) : people.every((each) => isNear(each));
  };
}

export type Administrator = {
  email: string;
  permissions: Permissions;
  profile: AccessProfile;
  reaches: (id: string) => boolean;
};
