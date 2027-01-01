import type { Environment } from '#source/infrastructure/cloudflare';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { chosenBranches } from '#source/infrastructure/access-profile';
import { accessRules } from '#source/infrastructure/access-rules';
import { peopleOfChange } from '#source/infrastructure/people-of-change';
import { allTreeEntries } from '#source/infrastructure/stored-tree-changes';
import { KeyPrefix } from '#source/infrastructure/wire-format';

export async function branchReach(environment: Environment, email: string): Promise<BranchReach> {
  const [access, entries, personId, rules] = await Promise.all([
    environment.SUGESTOES.get(`${KeyPrefix.ACCESS}${email}`),
    allTreeEntries(environment),
    environment.SUGESTOES.get(`${KeyPrefix.ACCESS_PERSON}${email}`),
    accessRules(environment),
  ]);
  const branches = new Map(rules.branchesByPerson);
  for (const { change } of entries) {
    if (change.kind !== ChangeKind.ADDITION || branches.has(change.person.id)) {
      continue;
    }
    const near = peopleOfChange(change).flatMap((id) => branches.get(id) ?? []);
    branches.set(change.person.id, near);
  }
  const chosen = chosenBranches(access);
  const own = new Set(chosen.length === 0 ? branches.get(personId ?? '') : chosen);
  const isNear = (id: string): boolean => (branches.get(id) ?? []).some((each) => own.has(each));
  const documentPeople = new Map(rules.documents.map(({ id, people }) => [id, people]));
  return {
    isNear,
    peopleOf: (id) => rules.peopleBySubject.get(id) ?? documentPeople.get(id) ?? [],
  };
}

type BranchReach = {
  isNear: (id: string) => boolean;
  peopleOf: (id: string) => ReadonlyArray<string>;
};
