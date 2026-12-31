import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { branchReach } from '#source/infrastructure/branch-reach';
import { normalizedEmail } from '#source/infrastructure/email';
import { peopleOfChange } from '#source/infrastructure/people-of-change';
import { KeyPrefix, wireFields } from '#source/infrastructure/wire-format';

const OWNER_SEPARATOR = ',';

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

export function isOwner(environment: Environment, email: string): boolean {
  return ownersOf(environment).includes(email);
}

export function ownerRights(email: string): Administrator {
  return { email, isOwner: true, reaches: () => true };
}

export function ownersOf(environment: Environment): ReadonlyArray<string> {
  const emails = new Set<string>();
  const configured = (environment.ACCESS_ADMINISTRATORS ?? '').split(OWNER_SEPARATOR);
  for (const entry of configured) {
    const email = normalizedEmail(entry);
    if (email == null) {
      continue;
    }
    emails.add(email);
  }
  return [...emails];
}

export function reachesEntry({ reaches }: Administrator, { change }: TreeEntry): boolean {
  return peopleOfChange(change).some((id) => reaches(id));
}

export function reachesSuggestion(
  { reaches }: Administrator,
  { suggestion }: StoredSuggestion,
): boolean {
  const hypothesisId = suggestion[wireFields.hypothesisId];
  const personId = suggestion[wireFields.personId];
  const subject =
    typeof hypothesisId === 'string' && hypothesisId.length > 0 ? hypothesisId : personId;
  return reaches(typeof subject === 'string' ? subject : '');
}

async function branchRights(environment: Environment, email: string): Promise<Administrator> {
  const { isNear, peopleOf } = await branchReach(environment, email);
  const reaches = (id: string): boolean => {
    const people = peopleOf(id);
    return people.length === 0 ? isNear(id) : people.every((each) => isNear(each));
  };
  return { email, isOwner: false, reaches };
}

export type Administrator = { email: string; isOwner: boolean; reaches: (id: string) => boolean };
