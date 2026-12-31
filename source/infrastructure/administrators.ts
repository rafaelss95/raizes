import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { branchReach } from '#source/infrastructure/branch-reach';
import { lockedIdsFor } from '#source/infrastructure/documents';
import { isOwner, ownersOf } from '#source/infrastructure/owners';
import { peopleOfChange } from '#source/infrastructure/people-of-change';
import { KeyPrefix, wireFields } from '#source/infrastructure/wire-format';

export async function administratorOf(
  environment: Environment,
  email: string,
): Promise<Administrator | null> {
  if (isOwner(environment, email)) {
    return ownerRights(email);
  }
  return (await isBranchAdministrator(environment, email))
    ? branchRights(environment, email)
    : null;
}

export async function isOwnerAlone(environment: Environment): Promise<boolean> {
  const { keys } = await environment.SUGESTOES.list({ prefix: KeyPrefix.ADMINISTRATOR });
  return ownersOf(environment).length === 1 && keys.length === 0;
}

export async function isBranchAdministrator(
  environment: Environment,
  email: string,
): Promise<boolean> {
  return (await environment.SUGESTOES.get(`${KeyPrefix.ADMINISTRATOR}${email}`)) != null;
}

export function ownerRights(email: string): Administrator {
  return { email, isOwner: true, reaches: () => true };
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

async function branchRights(environment: Environment, email: string): Promise<Administrator> {
  const [{ isNear, peopleOf }, lockedIds] = await Promise.all([
    branchReach(environment, email),
    lockedIdsFor(environment, email),
  ]);
  const reaches = (id: string): boolean => {
    const people = peopleOf(id);
    if (lockedIds.has(id)) {
      return false;
    }
    return people.length === 0 ? isNear(id) : people.every((each) => isNear(each));
  };
  return { email, isOwner: false, reaches };
}

export type Administrator = { email: string; isOwner: boolean; reaches: (id: string) => boolean };
