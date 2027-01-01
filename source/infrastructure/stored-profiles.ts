import type { Environment } from '#source/infrastructure/cloudflare';
import type { Permissions, Profiles } from '#source/infrastructure/profile-permissions';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { AccessAction, recordAccessChange } from '#source/infrastructure/access-log';
import {
  AccessProfile,
  chosenBranches,
  isAdministratorProfile,
  storedAccess,
} from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import {
  permissionsIn,
  permissionsOrNull,
  configurableProfileOrNull,
  profilesFrom,
} from '#source/infrastructure/profile-permissions';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const PROFILES_KEY = 'access-profiles';

export async function accessProfileOf(
  environment: Environment,
  email: string,
): Promise<AccessProfile | null> {
  if (isOwner(environment, email)) {
    return AccessProfile.OWNER;
  }
  const text = await environment.SUGESTOES.get(`${KeyPrefix.ACCESS}${email}`);
  if (text == null) {
    return null;
  }
  const { hasEnded, profile } = storedAccess(text);
  return hasEnded ? null : profile;
}

export async function branchAdministrators(
  environment: Environment,
): Promise<ReadonlyArray<BranchAdministrator>> {
  const keys = await storedKeys(environment, KeyPrefix.ACCESS);
  const administrators = await Promise.all(
    keys.map(async ({ name }) => {
      const [personId, text] = await Promise.all([
        linkedPersonId(environment, name.slice(KeyPrefix.ACCESS.length)),
        environment.SUGESTOES.get(name),
      ]);
      return personId != null && isAdministratorProfile(storedAccess(text).profile)
        ? { branches: chosenBranches(text), personId }
        : null;
    }),
  );
  return administrators.filter((administrator) => administrator != null);
}

export async function accessProfiles(environment: Environment): Promise<Profiles> {
  return profilesFrom(parsedJson(await environment.SUGESTOES.get(PROFILES_KEY)));
}

export async function changeProfile(
  environment: Environment,
  request: Request,
  text: string,
  owner: string,
): Promise<Response> {
  const name = configurableProfileOrNull(text);
  const permissions = permissionsOrNull(await sentBody(request));
  if (name == null || permissions == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const known = await accessProfiles(environment);
  const profiles = { ...known, [name]: permissions };
  await environment.SUGESTOES.put(PROFILES_KEY, JSON.stringify(profiles));
  await recordAccessChange(environment, {
    action: AccessAction.PERMISSIONS,
    after: permissions,
    before: known[name],
    by: owner,
    value: name,
  });
  return successResponse({ profiles });
}

export async function chosenBranchesOf(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<string>> {
  return isOwner(environment, email)
    ? []
    : chosenBranches(await environment.SUGESTOES.get(`${KeyPrefix.ACCESS}${email}`));
}

export function linkedPersonId(environment: Environment, email: string): Promise<string | null> {
  return environment.SUGESTOES.get(`${KeyPrefix.ACCESS_PERSON}${email}`);
}

export async function permissionsOf(environment: Environment, email: string): Promise<Permissions> {
  const [profiles, profile] = await Promise.all([
    accessProfiles(environment),
    accessProfileOf(environment, email),
  ]);
  return permissionsIn(profiles, profile);
}

export type BranchAdministrator = { branches: ReadonlyArray<string>; personId: string };
